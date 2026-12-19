"""Local preview server with single-range requests for browser video players."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import re, time, access

class Handler(SimpleHTTPRequestHandler):
    def do_POST(self):
        access.api(self)

    def list_directory(self,path):
        self.send_error(404)

    def end_headers(self):
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("X-Frame-Options","DENY")
        super().end_headers()

    def send_head(self):
        self.remaining=None
        path=Path(self.translate_path(self.path))
        try:
            name=path.resolve().relative_to(Path.cwd()).as_posix()
        except ValueError:
            return self.send_error(403)
        if name=='app/workspace.js':
            _,member=access.member(self)
            if not member or time.time()-member['checked']>75:
                return self.send_error(401)
        if name not in ('.','app','trailer') and (name.startswith('.') or path.suffix not in ('.css','.js','.html','.svg','.webp','.mp4','.woff','.woff2') or name.startswith(('node_modules/','cinema/','shots/'))):
            return self.send_error(404)
        if not path.is_file() or path.suffix != '.mp4':
            return super().send_head()
        size=path.stat().st_size
        match=re.fullmatch(r'bytes=(\d*)-(\d*)',self.headers.get('Range',''))
        first,last=0,size-1
        if match:
            lo,hi=match.groups()
            if lo:
                first=int(lo)
                if hi:last=min(int(hi),last)
            elif hi:first=max(0,size-int(hi))
            if first>last:
                self.send_response(416)
                self.send_header('Content-Range',f'bytes */{size}')
                self.end_headers()
                return None
        self.remaining=last-first+1
        self.send_response(206 if match else 200)
        self.send_header('Accept-Ranges','bytes')
        if match:self.send_header('Content-Range',f'bytes {first}-{last}/{size}')
        self.send_header('Content-Length',str(self.remaining))
        self.send_header('Content-Type','video/mp4')
        self.end_headers()
        source=path.open('rb')
        source.seek(first)
        return source

    def copyfile(self,source,out):
        try:
            if self.remaining is None:return super().copyfile(source,out)
            while self.remaining:
                chunk=source.read(min(self.remaining,65536))
                if not chunk:break
                out.write(chunk)
                self.remaining-=len(chunk)
        except (BrokenPipeError,ConnectionResetError):
            return

if __name__=='__main__':
    ThreadingHTTPServer(('127.0.0.1',8137),Handler).serve_forever()
