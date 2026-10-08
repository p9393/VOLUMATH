$core = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\NinjaTrader.Core.dll')
$rithmic = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\NinjaTrader.Rithmic.dll')
$rapi = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\rapiplus.dll')

Write-Output "Searching Core for UsePluginData..."
foreach ($t in $core.GetTypes()) {
    if ($t.GetMember('UsePluginData').Length -gt 0) {
        Write-Output "Core: $($t.FullName)"
    }
}

Write-Output "Searching Rithmic for UsePluginData..."
foreach ($t in $rithmic.GetTypes()) {
    if ($t.GetMember('UsePluginData').Length -gt 0) {
        Write-Output "Rithmic: $($t.FullName)"
    }
}
