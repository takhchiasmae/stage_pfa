$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$ProjectRoot = Split-Path -Parent $ScriptDir

Write-Host "Creating development admin user..."
& "$ProjectRoot\.venv\Scripts\python.exe" "$ScriptDir\create_dev_admin.py"
Write-Host "Done."
