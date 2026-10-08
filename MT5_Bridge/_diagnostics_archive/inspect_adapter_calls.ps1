$asm = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\NinjaTrader.Rithmic.dll')
$type = $asm.GetType('NinjaTrader.Rithmic.Adapter')
$module = $type.Module

foreach ($m in $type.GetMethods([System.Reflection.BindingFlags]'Public,NonPublic,Instance')) {
    if ($m.Name -match 'Connect|Login|Init|Plug') {
        Write-Output "=== METHOD: $($m.Name) ==="
        $body = $m.GetMethodBody()
        if ($body) {
            $bytes = $body.GetILAsByteArray()
            for ($i = 0; $i -lt $bytes.Length - 4; $i++) {
                $op = $bytes[$i]
                if ($op -in 0x6F, 0x73, 0x28) { # call, newobj, callvirt
                    $token = [System.BitConverter]::ToInt32($bytes, $i + 1)
                    try {
                        $member = $module.ResolveMember($token)
                        if ($member.DeclaringType.FullName -match 'rapi|Rithmic|omnesys') {
                            Write-Output "   CALL: $($member.DeclaringType.Name).$($member.Name)"
                        }
                    } catch {}
                }
                if ($op -eq 0x72) {
                    $token = [System.BitConverter]::ToInt32($bytes, $i + 1)
                    try {
                        $str = $module.ResolveString($token)
                        Write-Output "   STR: $str"
                    } catch {}
                }
            }
        }
    }
}
