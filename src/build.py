from pathlib import Path
for name in ('set','cast','play'):
 exec(compile(Path(f'src/{name}.py').read_text(),name+'.py','exec'))
