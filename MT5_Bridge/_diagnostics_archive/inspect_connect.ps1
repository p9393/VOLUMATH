$asm = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\NinjaTrader.Rithmic.dll')
$type = $asm.GetType('NinjaTrader.Rithmic.Adapter')
$connectMethod = $type.GetMethod('Connect', [System.Reflection.BindingFlags]'Public,NonPublic,Instance')
Write-Output "Connect method found: $($connectMethod.ToString())"

# Let's inspect string literals referenced by NinjaTrader.Rithmic.dll
$module = $type.Module
$body = $connectMethod.GetMethodBody()
$bytes = $body.GetILAsByteArray()

# Print any strings in the method or fields
for ($i = 0; $i -lt $bytes.Length - 4; $i++) {
    if ($bytes[$i] -eq 0x72) { # ldstr opcode
        $token = [System.BitConverter]::ToInt32($bytes, $i + 1)
        try {
            $str = $module.ResolveString($token)
            Write-Output "LDSTR: $str"
        } catch {}
    }
}
