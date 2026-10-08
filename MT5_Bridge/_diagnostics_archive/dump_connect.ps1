Add-Type -TypeDefinition @"
using System;
using System.Reflection;
using System.Text;

public class Disassembler
{
    public static void DumpMethod(MethodInfo m)
    {
        var body = m.GetMethodBody();
        if (body == null) return;
        var bytes = body.GetILAsByteArray();
        var module = m.Module;
        
        Console.WriteLine("=== Method " + m.DeclaringType.Name + "." + m.Name + " (IL: " + bytes.Length + " bytes) ===");
        int i = 0;
        while (i < bytes.Length)
        {
            byte op = bytes[i];
            if (op == 0x72 && i + 4 < bytes.Length) // ldstr
            {
                int token = BitConverter.ToInt32(bytes, i + 1);
                try {
                    string s = module.ResolveString(token);
                    Console.WriteLine(string.Format("IL_{0:X4}: ldstr \"{1}\"", i, s));
                } catch {}
                i += 5;
            }
            else if ((op == 0x6F || op == 0x28 || op == 0x73) && i + 4 < bytes.Length) // call, callvirt, newobj
            {
                int token = BitConverter.ToInt32(bytes, i + 1);
                try {
                    var member = module.ResolveMember(token);
                    Console.WriteLine(string.Format("IL_{0:X4}: {1} {2}.{3}", i, op == 0x73 ? "newobj" : "call", member.DeclaringType.Name, member.Name));
                } catch {}
                i += 5;
            }
            else if ((op == 0x7B || op == 0x7D || op == 0x7E || op == 0x80) && i + 4 < bytes.Length) // ldfld, stfld, ldsfld, stsfld
            {
                int token = BitConverter.ToInt32(bytes, i + 1);
                try {
                    var member = module.ResolveField(token);
                    Console.WriteLine(string.Format("IL_{0:X4}: fld {1}.{2}", i, member.DeclaringType.Name, member.Name));
                } catch {}
                i += 5;
            }
            else
            {
                i++;
            }
        }
    }
}
"@

$asm = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\NinjaTrader.Rithmic.dll')
$adapter = $asm.GetType('NinjaTrader.Rithmic.Adapter')
[Disassembler]::DumpMethod($adapter.GetMethod('Connect', [System.Reflection.BindingFlags]'Public,NonPublic,Instance'))
