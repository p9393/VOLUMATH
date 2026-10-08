$asm = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\NinjaTrader.Rithmic.dll')
$type = $asm.GetType('NinjaTrader.Rithmic.Adapter')

# Let's see all methods in NinjaTrader.Rithmic.Adapter that mention UsePluginData or plugin
foreach ($m in $type.GetMethods([System.Reflection.BindingFlags]'Public,NonPublic,Instance,Static')) {
    $body = $m.GetMethodBody()
    if ($body) {
        $bytes = $body.GetILAsByteArray()
        for ($i = 0; $i -lt $bytes.Length - 4; $i++) {
            if ($bytes[$i] -in 0x6F, 0x28) {
                $token = [System.BitConverter]::ToInt32($bytes, $i + 1)
                try {
                    $member = $type.Module.ResolveMember($token)
                    if ($member.Name -match 'Plugin') {
                        Write-Output "Method $($m.Name) calls $($member.DeclaringType.Name).$($member.Name)"
                    }
                } catch {}
            }
            if ($bytes[$i] -eq 0x72) {
                $token = [System.BitConverter]::ToInt32($bytes, $i + 1)
                try {
                    $str = $type.Module.ResolveString($token)
                    if ($str -match 'Plugin|3010|3011|3012|3013|127|localhost') {
                        Write-Output "Method $($m.Name) has string: $str"
                    }
                } catch {}
            }
        }
    }
}
