# Throwaway spike S5 (task 8.3): capture raw stdout, stderr and exit code of one gate run.
# Usage: pwsh spikes/s5/run-gates.ps1 <candidate-pack.json> <run-number> <label>
param([string]$Pack, [string]$N, [string]$Label)
$d = "spikes/s5/run-1/gates/run-$N"
New-Item -ItemType Directory -Force $d | Out-Null
$cmd = "node spikes/s5/run-gates.ts $Pack $d $Label"
$p = Start-Process node -ArgumentList "spikes/s5/run-gates.ts", $Pack, $d, $Label -NoNewWindow -Wait -PassThru -RedirectStandardOutput "$d/stdout.txt" -RedirectStandardError "$d/stderr.txt"
[System.IO.File]::WriteAllText("$d/exit-code.txt", [string]$p.ExitCode)
[System.IO.File]::WriteAllText("$d/command.txt", $cmd)
Write-Output "exit=$($p.ExitCode)"
