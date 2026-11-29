#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
import subprocess,socket,time,struct,json
from pathlib import Path
import argparse,tempfile
parser=argparse.ArgumentParser(description='Check the MATEKH743HD SITL profile without Android')
parser.add_argument('--simulator',required=True)
args=parser.parse_args()
exe=str(Path(args.simulator).resolve())
work=tempfile.TemporaryDirectory(prefix='inav-matek-demo-')
probe=socket.socket();probe.bind(('127.0.0.1',5760));probe.close()
state=str(Path(work.name)/'demo.bin')
log=open(Path(work.name)/'simulator.log','w')
p=subprocess.Popen([exe,'--path='+state],stdout=log,stderr=subprocess.STDOUT)
def crc(data):
 c=0
 for b in data:
  c^=b
  for _ in range(8):c=((c<<1)^0xd5)&255 if c&128 else(c<<1)&255
 return c
try:
 for _ in range(100):
  try:s=socket.create_connection(('127.0.0.1',5760),.2);break
  except OSError:
   if p.poll() is not None:raise RuntimeError('Simulator exited')
   time.sleep(.1)
 else:raise RuntimeError('No socket')
 s.settimeout(3)
 def query(code,payload=b'',allow_error=False):
  data=b'\x00'+struct.pack('<HH',code,len(payload))+payload;s.sendall(b'$X<'+data+bytes([crc(data)]))
  buf=b''
  while len(buf)<8:buf+=s.recv(8192)
  assert buf[:2]==b'$X',buf[:20]
  n=struct.unpack_from('<H',buf,6)[0]
  while len(buf)<n+9:buf+=s.recv(8192)
  assert crc(buf[3:-1])==buf[-1]
  if allow_error and buf[2]==ord('!'):return None
  assert buf[2]==ord('>'),(hex(code),buf)
  return buf[8:-1]
 for code in [1,4,96,0x20a0,0x20a1,0x20a3,0x20a4,0x20a5,0x20a7,0x20a8,0x210d,0x210e]:
  r=query(code);print(hex(code),len(r),r[:35].hex(),flush=True)
  if code==96:assert b'MS' in r and r[9]&0x1f==0x1f,r
  if code==0x20a3:assert len(r)==211
  if code==0x20a4:assert len(r)==120
  if code==0x210d:
   assert len(r)==15*6
   assert [r[i*6] for i in range(12)]==[2,2,4,4,4,4,3,3,3,3,11,11]
  if code==0x20a8:assert list(r)==[1,4,4,2,8,8],list(r)
  if code==0x20a0:assert r[0]==1 and struct.unpack_from('<H',r,3)[0]>1000
 # Point-setting new timer protocol, with ACK; then EEPROM persists it.
 assert query(0x20a6,bytes([1,1,4,5]))==bytes([1,0])
 r=query(0x20a5);assert r[2+4*3+1]==5
 assert query(0x20a6,bytes([1,1,11,5]),True) is None,'S12 cannot DShot'
 query(250)
 s.close();p.terminate();p.wait(timeout=3)
 p=subprocess.Popen([exe,'--path='+state],stdout=log,stderr=subprocess.STDOUT)
 time.sleep(1);s=socket.create_connection(('127.0.0.1',5760),3);s.settimeout(3)
 r=query(0x20a5);assert r[2+4*3+1]==5
 print('PASS timer change/save/restart/readback, rejected DMA-less group',flush=True)
finally:
 p.terminate();p.wait(timeout=3);log.close();work.cleanup()
