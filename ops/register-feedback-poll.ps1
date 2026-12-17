# Run only from the reviewed production checkout after release approval.
$ErrorActionPreference = 'Stop'
$node = (Get-Command node).Source
$worker = Join-Path $PSScriptRoot 'poll-feedback.mjs'
$action = New-ScheduledTaskAction -Execute "$env:SystemRoot\System32\conhost.exe" -Argument "--headless `"$node`" `"$worker`"" -WorkingDirectory (Split-Path $PSScriptRoot)
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 10)
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 5)
Register-ScheduledTask -TaskName 'Tavern Tool private feedback poll' -Action $action -Trigger $trigger -Settings $settings -Description 'Private feedback to durable Autark agent tasks; no public issues.' -Force
