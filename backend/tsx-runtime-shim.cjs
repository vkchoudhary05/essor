// Node on some Windows installations can fail in os.userInfo() before tsx
// starts. tsx only needs a stable cache-directory suffix here, so provide the
// POSIX-style function it checks for without reading the Windows user profile.
if (process.platform === 'win32' && typeof process.geteuid !== 'function') {
  process.geteuid = () => process.env.USERNAME || 'essor';
}

if (process.platform === 'win32') {
  const os = require('node:os');
  os.userInfo = () => ({
    username: process.env.USERNAME || 'essor',
    uid: -1,
    gid: -1,
    shell: null,
    homedir: process.env.USERPROFILE || process.cwd()
  });
}
