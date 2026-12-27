import {chromium} from 'playwright-core'

// Default to headless ANGLE/SwiftShader for reproducible WebGL 2 checks
// on a build machine. Explicit NATIVE=1 uses the browser's own preferences.
// MESA=gl requires X11 and an OpenGL driver (Xvfb and llvmpipe work).
export function launchBrowser(){
 const {CHROME,MESA,NATIVE,HEADED}=process.env
 const args=MESA?
  ['--use-gl=angle','--use-angle='+MESA,'--ignore-gpu-blocklist','--enable-webgl','--disable-software-rasterizer','--ozone-platform=x11']:
  NATIVE?[]:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']
 return chromium.launch({executablePath:CHROME||'/usr/bin/chromium',args,headless:!MESA&&!HEADED,timeout:90000})
}
