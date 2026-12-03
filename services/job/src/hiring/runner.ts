/**
 * Runs untrusted candidate code against test cases.
 *
 * CODE_RUNNER=docker  (default) – each submission runs in a throw-away Docker
 *                     container: no network, read-only root FS, 256 MB RAM,
 *                     1 CPU, process limit, per-test time limit.
 *                     Needs Docker Desktop / dockerd running on this machine.
 * CODE_RUNNER=judge0  – sends code to a Judge0 server (JUDGE0_URL), e.g.
 *                     https://judge0-ce.p.rapidapi.com with JUDGE0_KEY set,
 *                     or a self-hosted Judge0 URL. Use this in production.
 *
 * Candidate code is NEVER executed directly on the host.
 */
import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import axios from "axios";

export type Language = "python" | "javascript" | "cpp" | "java";
export const LANGUAGES: Language[] = ["python", "javascript", "cpp", "java"];

export interface TestCase {
  input: string;
  output: string;
}

export type RunStatus =
  | "passed"
  | "wrong_answer"
  | "compile_error"
  | "runtime_error"
  | "timeout"
  | "runner_error";

export interface TestResult {
  status: RunStatus;
  stdout: string;
  stderr: string;
}

const TIME_LIMIT_SEC = 3;
const MAX_CODE_LEN = 50_000;
const MAX_OUTPUT = 64 * 1024;

/** Compare ignoring trailing spaces on each line and trailing blank lines */
export const sameOutput = (a: string, b: string) => {
  const norm = (s: string) =>
    s
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map((l) => l.trimEnd())
      .join("\n")
      .trim();
  return norm(a) === norm(b);
};

/* ------------------------------------------------------------------ */
/* Docker runner                                                       */
/* ------------------------------------------------------------------ */
const DOCKER: Record<
  Language,
  { image: string; file: string; compile?: string; run: string }
> = {
  python: { image: "python:3.12-alpine", file: "main.py", run: "python3 main.py" },
  javascript: { image: "node:20-alpine", file: "main.js", run: "node main.js" },
  cpp: {
    image: "gcc:13",
    file: "main.cpp",
    compile: "g++ -O2 -std=c++17 -o /tmp/main main.cpp",
    run: "/tmp/main",
  },
  java: {
    image: "eclipse-temurin:21-jdk-alpine",
    file: "Main.java",
    compile: "javac -d /tmp Main.java",
    run: "java -Xmx200m -cp /tmp Main",
  },
};

const runProcess = (
  cmd: string,
  args: string[],
  timeoutMs: number
): Promise<{ code: number | null; stdout: string; stderr: string; timedOut: boolean }> =>
  new Promise((resolve) => {
    const child = spawn(cmd, args, { windowsHide: true });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeoutMs);
    child.stdout.on("data", (d) => (stdout = (stdout + d).slice(0, MAX_OUTPUT)));
    child.stderr.on("data", (d) => (stderr = (stderr + d).slice(0, MAX_OUTPUT)));
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({ code: -1, stdout, stderr: stderr + e.message, timedOut });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr, timedOut });
    });
  });

const runDocker = async (
  language: Language,
  code: string,
  tests: TestCase[]
): Promise<TestResult[]> => {
  const cfg = DOCKER[language];
  const dir = await mkdtemp(path.join(tmpdir(), "hh-run-"));
  try {
    await writeFile(path.join(dir, cfg.file), code);
    await Promise.all(
      tests.map((t, i) => writeFile(path.join(dir, `in_${i}.txt`), t.input))
    );

    // One container per submission: compile once, then run every test.
    const script = [
      "cd /box",
      cfg.compile
        ? `${cfg.compile} 2> /box/compile_err.txt || { echo CE > /box/status.txt; exit 0; }`
        : "true",
      `for i in $(seq 0 ${tests.length - 1}); do`,
      `  timeout ${TIME_LIMIT_SEC} ${cfg.run} < /box/in_$i.txt > /box/out_$i.txt 2> /box/err_$i.txt`,
      "  echo $? > /box/code_$i.txt",
      "done",
      "echo OK > /box/status.txt",
    ].join("\n");

    const containerName = `hh-run-${path.basename(dir)}`.toLowerCase();
    const result = await runProcess(
      "docker",
      [
        "run",
        "--rm",
        "--name",
        containerName,
        "--network",
        "none",
        "--memory",
        "256m",
        "--memory-swap",
        "256m",
        "--cpus",
        "1",
        "--pids-limit",
        "128",
        "--read-only",
        "--tmpfs",
        "/tmp:rw,exec,size=128m",
        "--security-opt",
        "no-new-privileges",
        "--cap-drop",
        "ALL",
        "-v",
        `${dir}:/box`,
        cfg.image,
        "sh",
        "-c",
        script,
      ],
      // compile + tests + container start-up (first image pull can be slow)
      120_000
    );

    if (result.timedOut) {
      runProcess("docker", ["rm", "-f", containerName], 10_000).catch(() => {});
    }

    const status = await readFile(path.join(dir, "status.txt"), "utf8").catch(
      () => ""
    );

    if (!status) {
      const msg =
        result.stderr.includes("docker") || result.code === -1
          ? "Code runner unavailable (is Docker running?)"
          : result.stderr || "Code runner failed";
      return tests.map(() => ({ status: "runner_error", stdout: "", stderr: msg }));
    }

    if (status.trim() === "CE") {
      const err = await readFile(path.join(dir, "compile_err.txt"), "utf8").catch(
        () => ""
      );
      return tests.map(() => ({
        status: "compile_error",
        stdout: "",
        stderr: err.slice(0, 4000),
      }));
    }

    return Promise.all(
      tests.map(async (t, i) => {
        const [out, err, codeTxt] = await Promise.all([
          readFile(path.join(dir, `out_${i}.txt`), "utf8").catch(() => ""),
          readFile(path.join(dir, `err_${i}.txt`), "utf8").catch(() => ""),
          readFile(path.join(dir, `code_${i}.txt`), "utf8").catch(() => "1"),
        ]);
        const exit = parseInt(codeTxt.trim(), 10);
        const stdout = out.slice(0, MAX_OUTPUT);
        const stderr = err.slice(0, 4000);
        let s: RunStatus;
        if (exit === 124 || exit === 137 || exit === 143) s = "timeout";
        else if (exit !== 0) s = "runtime_error";
        else s = sameOutput(stdout, t.output) ? "passed" : "wrong_answer";
        return { status: s, stdout, stderr };
      })
    );
  } finally {
    rm(dir, { recursive: true, force: true }).catch(() => {});
  }
};

/* ------------------------------------------------------------------ */
/* Judge0 runner                                                       */
/* ------------------------------------------------------------------ */
const JUDGE0_LANG: Record<Language, number> = {
  python: 71, // Python 3.8
  javascript: 63, // Node.js 12
  cpp: 54, // C++ (GCC 9.2)
  java: 62, // Java (OpenJDK 13)
};

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
const unb64 = (s?: string | null) => (s ? Buffer.from(s, "base64").toString("utf8") : "");

const judge0Headers = () => {
  const url = process.env.JUDGE0_URL as string;
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (process.env.JUDGE0_KEY) {
    h["X-RapidAPI-Key"] = process.env.JUDGE0_KEY;
    h["X-RapidAPI-Host"] = new URL(url).host;
  }
  return h;
};

const runJudge0 = async (
  language: Language,
  code: string,
  tests: TestCase[]
): Promise<TestResult[]> => {
  const base = (process.env.JUDGE0_URL || "").replace(/\/$/, "");
  if (!base) {
    return tests.map(() => ({
      status: "runner_error",
      stdout: "",
      stderr: "JUDGE0_URL is not configured",
    }));
  }
  try {
    const { data: created } = await axios.post(
      `${base}/submissions/batch?base64_encoded=true`,
      {
        submissions: tests.map((t) => ({
          language_id: JUDGE0_LANG[language],
          source_code: b64(code),
          stdin: b64(t.input),
          cpu_time_limit: TIME_LIMIT_SEC,
          memory_limit: 256000,
        })),
      },
      { headers: judge0Headers(), timeout: 30000 }
    );
    const tokens: string[] = created.map((c: any) => c.token);

    // Poll until every submission finishes (status id > 2)
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      const { data } = await axios.get(
        `${base}/submissions/batch?tokens=${tokens.join(",")}&base64_encoded=true&fields=status,stdout,stderr,compile_output`,
        { headers: judge0Headers(), timeout: 30000 }
      );
      const subs: any[] = data.submissions;
      if (subs.every((s) => s.status?.id > 2)) {
        return subs.map((s, idx) => {
          const stdout = unb64(s.stdout);
          const id = s.status.id;
          if (id === 6)
            return { status: "compile_error", stdout: "", stderr: unb64(s.compile_output) };
          if (id === 5) return { status: "timeout", stdout, stderr: "" };
          if (id >= 7) return { status: "runtime_error", stdout, stderr: unb64(s.stderr) };
          return {
            status: sameOutput(stdout, tests[idx].output) ? "passed" : "wrong_answer",
            stdout,
            stderr: unb64(s.stderr),
          };
        });
      }
    }
    return tests.map(() => ({ status: "timeout", stdout: "", stderr: "Judge0 timed out" }));
  } catch (error: any) {
    const msg = `Judge0 error: ${error?.response?.status || ""} ${error.message}`;
    return tests.map(() => ({ status: "runner_error", stdout: "", stderr: msg }));
  }
};

/* ------------------------------------------------------------------ */
export const runTests = async (
  language: Language,
  code: string,
  tests: TestCase[]
): Promise<TestResult[]> => {
  if (!LANGUAGES.includes(language)) throw new Error("Unsupported language");
  if (!code || !code.trim()) {
    return tests.map(() => ({ status: "runtime_error", stdout: "", stderr: "No code submitted" }));
  }
  if (code.length > MAX_CODE_LEN) throw new Error("Code is too long");
  if (tests.length === 0) return [];
  return (process.env.CODE_RUNNER || "docker") === "judge0"
    ? runJudge0(language, code, tests)
    : runDocker(language, code, tests);
};
