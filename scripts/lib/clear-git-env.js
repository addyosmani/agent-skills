'use strict';

// Git tells its hooks which repository they run for through these variables, and
// they win over the working directory. A script that creates throwaway
// repositories would then run `git init`, `git config` and `git commit` on the
// contributor's own repository when it is started from a hook. Requiring this
// file drops them for the process and everything it spawns.
for (const name of [
  'GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR',
  'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES',
]) delete process.env[name];
