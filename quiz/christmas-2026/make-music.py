# One 12-hour sound track that follows the timetable: calm instrumentals, and the channel's own song in its breaks.
#   node -e "import('./memory.mjs').then(m=>console.log(JSON.stringify(m.frames.filter(f=>f.phase==='song').map(f=>f.at))))" > songs.json
#   python3 make-music.py songs.json CALM.m4a SONG.m4a christmas-day.m4a
import sys,json,subprocess
times,calm,song,out=json.load(open(sys.argv[1])),*sys.argv[2:5]
RATE,B=44100,4;DAY=12*3600
def pcm(path,filters,loop=False):
    return subprocess.Popen(['ffmpeg','-v','error',*(['-stream_loop','-1'] if loop else []),'-i',path,'-vn','-af',filters,'-ar',str(RATE),'-ac','2','-f','s16le','-'],stdout=subprocess.PIPE)
bed=pcm(calm,'anull',True).stdout
enc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(RATE),'-ac','2','-i','-','-c:a','aac','-b:a','128k',out],stdin=subprocess.PIPE)
def copy(src,n):
    while n>0:
        d=src.read(min(n,1<<20))
        if not d:break
        enc.stdin.write(d);n-=len(d)
    if n:enc.stdin.write(bytes(n))
import array
def ramp(data,up):
    a=array.array('h',data);n=len(a)//2
    for i in range(n):
        g=(i/n) if up else 1-i/n;a[2*i]=int(a[2*i]*g);a[2*i+1]=int(a[2*i+1]*g)
    return a.tobytes()
FADE=2*RATE*B;at=0
for t in times+[DAY]:
    enc.stdin.write(ramp(bed.read(FADE),True));copy(bed,(t-at)*RATE*B-2*FADE);enc.stdin.write(ramp(bed.read(FADE),False))
    if t<DAY:
        copy(pcm(song,'loudnorm=I=-18:TP=-2,afade=t=in:d=1,afade=t=out:st=83:d=2.5').stdout,90*RATE*B);at=t+90
enc.stdin.close();sys.exit(enc.wait())
