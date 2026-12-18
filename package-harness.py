"""Build a reproducible, source-only World Harness ZIP from tracked project files."""
import subprocess
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parent
include = ['skills', 'src', 'art', 'README.md', 'LICENSE', 'pack.json', 'test_pack.py',
           'requirements.txt', 'build.sh', 'intro.sh', 'stage.sh']
files = subprocess.check_output(['git', 'ls-files', '-z', '--', *include], cwd=root)
with ZipFile(root/'docs/world-harness.zip', 'w') as z:
    for name in files.decode().split('\0'):
        if not name:
            continue
        path = root/name
        if path.is_symlink() or not path.is_file():
            raise ValueError(name)
        entry = ZipInfo('world-harness/'+name)
        entry.external_attr = 0o100644 << 16
        z.writestr(entry, path.read_bytes(), compress_type=ZIP_DEFLATED)
