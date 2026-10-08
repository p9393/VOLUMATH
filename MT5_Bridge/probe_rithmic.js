// Probe Rithmic Plugin Protocol
const net = require('net');

function probe(port) {
  let received = 0;
  const s = net.connect({host: '127.0.0.1', port: port, timeout: 5000});

  s.on('connect', () => {
    console.log('Connected to port ' + port);

    // Test 1: newline
    s.write('\r\n');

    setTimeout(() => {
      const req = JSON.stringify({action: 'subscribe', symbol: 'ES', type: 'tick'}) + '\n';
      console.log('Sending JSON: ' + req.trim());
      s.write(req);
    }, 500);

    setTimeout(() => {
      const xml = '<RithmicMessage type="Login" user="BX07109"/>\n';
      console.log('Sending XML: ' + xml.trim());
      s.write(xml);
    }, 1000);

    setTimeout(() => {
      const payload = Buffer.from('PING');
      const lenBuf = Buffer.allocUnsafe(4);
      lenBuf.writeUInt32BE(payload.length, 0);
      console.log('Sending length-prefixed PING (' + (lenBuf.length + payload.length) + ' bytes)');
      s.write(Buffer.concat([lenBuf, payload]));
    }, 1500);

    setTimeout(() => {
      // Try protobuf-style: just raw bytes that look like a login request
      const payload2 = Buffer.from([
        0x0a, 0x08, // field 1 (type=2, login), 8 chars
        0x42, 0x58, 0x30, 0x37, 0x31, 0x30, 0x39, 0x00 // "BX07109"
      ]);
      const lenBuf2 = Buffer.allocUnsafe(4);
      lenBuf2.writeUInt32BE(payload2.length, 0);
      console.log('Sending protobuf-style login attempt');
      s.write(Buffer.concat([lenBuf2, payload2]));
    }, 2000);
  });

  s.on('data', (buf) => {
    received++;
    console.log('\n=== PORT ' + port + ' RECEIVED [' + received + '] ' + buf.length + ' bytes ===');
    console.log('HEX: ' + buf.slice(0, 80).toString('hex'));
    console.log('ASCII: ' + buf.slice(0, 80).toString('ascii').replace(/[^\x09\x0a\x0d\x20-\x7e]/g, '?'));
    try {
      const str = buf.toString('utf8');
      if (str.trim().startsWith('{') || str.trim().startsWith('<')) {
        console.log('PARSED: ' + str.substring(0, 300));
      }
    } catch(e) {}
  });

  s.on('error', (e) => console.log('Error on ' + port + ': ' + e.message));
  s.on('timeout', () => {
    console.log('Timeout on port ' + port + ' - no data received');
    s.destroy();
  });
  s.on('close', () => console.log('Closed: ' + port));
}

probe(3010);
setTimeout(() => probe(3013), 100);

setTimeout(() => {
  console.log('\nProbe complete.');
  process.exit(0);
}, 6000);
