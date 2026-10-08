$asm = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\NinjaTrader.Rithmic.dll')
$type = $asm.GetType('NinjaTrader.Rithmic.Adapter')
$connectMethod = $type.GetMethod('Connect', [System.Reflection.BindingFlags]'Public,NonPublic,Instance')

$stream = [System.IO.File]::ReadAllBytes('C:\Program Files (x86)\NinjaTrader 8\bin64\NinjaTrader.Rithmic.dll')
# search for "3010" or "127.0.0.1" or "localhost" or "Plugin" in the DLL
$text = [System.Text.Encoding]::ASCII.GetString($stream)
$matches = [regex]::Matches($text, '[\w\.\:]{4,30}')
foreach ($m in $matches) {
    if ($m.Value -match '3010|3011|3012|3013|Plugin|tcp|localhost|127\.0\.0\.1|omne') {
        Write-Output "MATCH: $($m.Value)"
    }
}
