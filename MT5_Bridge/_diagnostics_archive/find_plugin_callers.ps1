$rithmic = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\NinjaTrader.Rithmic.dll')

foreach ($t in $rithmic.GetTypes()) {
    foreach ($m in $t.GetMethods([System.Reflection.BindingFlags]'Public,NonPublic,Instance,Static')) {
        $body = $m.GetMethodBody()
        if ($body) {
            $bytes = $body.GetILAsByteArray()
            for ($i = 0; $i -lt $bytes.Length - 4; $i++) {
                if ($bytes[$i] -in 0x6F, 0x28) {
                    $token = [System.BitConverter]::ToInt32($bytes, $i + 1)
                    try {
                        $member = $rithmic.ManifestModule.ResolveMember($token)
                        if ($member.Name -eq 'get_UsePluginData') {
                            Write-Output "Found in $($t.FullName).$($m.Name)"
                        }
                    } catch {}
                }
            }
        }
    }
}
