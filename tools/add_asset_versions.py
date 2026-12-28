"""CSS·JS 주소에 파일 내용 해시(?v=xxxxxxxx)를 붙인다 (2026-12-18).

GitHub Pages는 assets/*.css·*.js를 약 10분 캐시해서, 배포 직후 방문자가 예전 CSS로
깨진 화면을 볼 수 있었다. 파일 내용이 바뀌면 주소도 바뀌므로 배포 즉시 새 파일을 받는다.
파일이 그대로면 해시도 그대로라 캐시는 계속 쓰인다.

- build_en_pages.py 마지막에 자동 실행된다(동기화 sync_from_portfolio.py도 그 경로를 탄다)
- 따로 실행: python3 tools/add_asset_versions.py docs
- 여러 번 실행해도 결과가 같다(기존 ?v= 값을 새 해시로 바꾼다)
"""
import hashlib
import re
import sys
from pathlib import Path

REF = re.compile(r'(?P<attr>href|src)="(?P<path>(?:/|(?:\.\./)*)assets/[\w./-]+\.(?:css|js))(?:\?v=[0-9a-f]+)?"')


def main(root):
    root = Path(root).resolve()
    cache = {}

    def ver(asset):
        if asset not in cache:
            cache[asset] = hashlib.sha256(asset.read_bytes()).hexdigest()[:8] if asset.is_file() else None
        return cache[asset]

    changed = 0
    for page in sorted(root.rglob('*.html')):
        s = page.read_text(encoding='utf-8')

        def sub(m):
            path = m.group('path')
            # 404.html은 /assets/…처럼 사이트 루트 기준 주소를 쓴다
            v = ver((root / path[1:]) if path.startswith('/') else (page.parent / path).resolve())
            if v is None:
                return m.group(0)
            return f'{m.group("attr")}="{path}?v={v}"'

        t = REF.sub(sub, s)
        if t != s:
            page.write_text(t, encoding='utf-8')
            changed += 1
    print(f'asset versions: {changed} pages updated')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'docs')
