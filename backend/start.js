const { spawnSync, spawn } = require("child_process");
const path = require("path");
const fs = require("fs");

const backendDir = __dirname;
const isWin = process.platform === "win32";
const venvDir = path.join(backendDir, ".venv");
const venvPython = isWin
  ? path.join(venvDir, "Scripts", "python.exe")
  : path.join(venvDir, "bin", "python");

function isVenvValid() {
  if (!fs.existsSync(venvPython)) return false;
  const res = spawnSync(venvPython, ["-c", "import fastapi, uvicorn"], {
    cwd: backendDir,
    stdio: "ignore",
  });
  return res.status === 0;
}

function findSystemPython() {
  const candidates = isWin
    ? [
        ["python", []],
        ["py", ["-3"]],
        ["python3", []],
      ]
    : [
        ["python3", []],
        ["python", []],
      ];

  for (const [cmd, args] of candidates) {
    const res = spawnSync(
      cmd,
      [...args, "-c", "import sys; print(sys.executable)"],
      { encoding: "utf-8" }
    );
    if (res.status === 0 && res.stdout.trim()) {
      return { cmd, args, executable: res.stdout.trim() };
    }
  }
  return null;
}

function ensureVenv() {
  if (isVenvValid()) return;

  const sysPython = findSystemPython();
  if (!sysPython) {
    console.error(
      "[backend] 시스템에서 Python을 찾을 수 없습니다. Python을 설치하고 PATH에 추가해주세요."
    );
    process.exit(1);
  }

  console.log(
    `[backend] 현재 PC의 Python 감지됨: ${sysPython.executable}`
  );
  console.log("[backend] 현재 PC 환경에 맞게 .venv 가상환경을 재설정합니다...");

  const venvRes = spawnSync(
    sysPython.cmd,
    [...sysPython.args, "-m", "venv", "--clear", ".venv"],
    { cwd: backendDir, stdio: "inherit" }
  );
  if (venvRes.status !== 0) {
    console.error("[backend] 가상환경(.venv) 생성에 실패했습니다.");
    process.exit(venvRes.status || 1);
  }

  console.log("[backend] 의존성 패키지(requirements.txt) 설치 중...");
  const pipRes = spawnSync(
    venvPython,
    ["-m", "pip", "install", "-r", "requirements.txt"],
    { cwd: backendDir, stdio: "inherit" }
  );
  if (pipRes.status !== 0) {
    console.error("[backend] 패키지 설치에 실패했습니다.");
    process.exit(pipRes.status || 1);
  }
}

ensureVenv();

const child = spawn(
  venvPython,
  ["-m", "uvicorn", "app.main:app", "--reload", "--port", "8000"],
  { cwd: backendDir, stdio: "inherit" }
);

child.on("exit", (code) => process.exit(code ?? 0));

