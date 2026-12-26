"""glTF 2.0 core accessor packing. Position, normal and index bytes stay unchanged."""
from pathlib import Path
import struct,json,sys
def compact(file,byte=False):
    raw=file.read_bytes()
    n=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+n])
    src=raw[28+n:];buf=bytearray()
    ids={p['attributes']['COLOR_0'] for m in doc['meshes'] for p in m['primitives']}
    attrs={doc['accessors'][i]['bufferView']:doc['accessors'][i] for i in ids}
    for j,v in enumerate(doc['bufferViews']):
        off=v.get('byteOffset',0);data=src[off:off+v['byteLength']]
        if j in attrs:
            a=attrs[j];assert a['type']=='VEC3' and a['componentType']==5126 and len(data)==12*a['count']
            mx=255 if byte else 65535
            pack=struct.Struct('<4B' if byte else '<4H').pack
            data=b''.join(pack(*(min(mx,max(0,round(c*mx))) for c in rgb),mx) for rgb in struct.iter_unpack('<3f',data))
            a.update(type='VEC4',componentType=5121 if byte else 5123,normalized=True)
        v.update(byteOffset=len(buf),byteLength=len(data))
        buf+=data;buf+=b'\0'*(-len(buf)%4)
    doc['buffers'][0]['byteLength']=len(buf)
    j=json.dumps(doc,ensure_ascii=False,separators=(',',':')).encode()
    j+=b' '*(-len(j)%4)
    file.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(j)+len(buf),len(j),b'JSON')+j+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
    print('Packed',file.name,len(raw),'->',file.stat().st_size)
if __name__=='__main__':compact(Path(sys.argv[1]),'--byte' in sys.argv)

