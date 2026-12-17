exec(open('src/set.py').read())
group('Cast')
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(Path.cwd()/'Set.blend'),compress=True)
