# checkpoint-lock.ps1 — 审核点文件锁管理 (Windows)
# 用途：根据审核点锁定/解锁变更目录内的文档文件，防止未审核就写入
#
# 用法：
#   powershell .claude/hooks/checkpoint-lock.ps1 init <变更目录>        — 初始化锁（全部设为只读）
#   powershell .claude/hooks/checkpoint-lock.ps1 unlock <变更目录> <审核点>  — 按审核点解锁对应文件
#
# 审核点 → 解锁文件映射：
#   A → design.md
#   B → tasks.md + test-cases.md
#   C → code-review.md

param(
    [Parameter(Mandatory=$true, Position=0)]
    [ValidateSet("init", "unlock")]
    [string]$Action,

    [Parameter(Mandatory=$true, Position=1)]
    [string]$ChangeDir,

    [Parameter(Position=2)]
    [string]$Checkpoint
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $ChangeDir -PathType Container)) {
    Write-Error "Error: 变更目录不存在: $ChangeDir"
    exit 1
}

function Lock-File {
    param([string]$FileName)
    $FilePath = Join-Path $ChangeDir $FileName
    if (Test-Path $FilePath) {
        Set-ItemProperty -Path $FilePath -Name IsReadOnly -Value $true
        Write-Host "  🔒 locked: $FileName"
    }
}

function Unlock-File {
    param([string]$FileName)
    $FilePath = Join-Path $ChangeDir $FileName
    if (Test-Path $FilePath) {
        Set-ItemProperty -Path $FilePath -Name IsReadOnly -Value $false
        Write-Host "  🔓 unlocked: $FileName"
    } else {
        Write-Host "  ⏭  not found (will be created): $FileName"
    }
}

switch ($Action) {
    "init" {
        Write-Host "🔒 初始化文件锁: $ChangeDir"
        Lock-File "design.md"
        Lock-File "tasks.md"
        Lock-File "test-cases.md"
        Lock-File "code-review.md"
        Write-Host "✅ 锁定完成。审核点A通过后运行 unlock A 解锁 design.md。"
    }
    "unlock" {
        if ([string]::IsNullOrEmpty($Checkpoint)) {
            Write-Error "Error: unlock 需要指定审核点 (A/B/C)"
            exit 1
        }
        Write-Host "🔓 解锁审核点 ${Checkpoint}: $ChangeDir"
        switch ($Checkpoint) {
            "A" { Unlock-File "design.md" }
            "B" { Unlock-File "tasks.md"; Unlock-File "test-cases.md" }
            "C" { Unlock-File "code-review.md" }
            default {
                Write-Error "Error: 未知审核点: $Checkpoint (支持 A/B/C)"
                exit 1
            }
        }
        Write-Host "✅ 解锁完成。"
    }
}