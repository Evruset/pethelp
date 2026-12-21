import {spawn} from 'node:child_process';
if(Number(process.versions.node.split('.')[0])<22)throw Error('NODE_22_REQUIRED');
const child=spawn(process.execPath,['node_modules/expo/bin/cli','start','--web','--port','8158'],{cwd:new URL('../../apps/owner-app/',import.meta.url),stdio:'inherit',env:{...process.env,NODE_ENV:'development',EXPO_PUBLIC_API_BASE_URL:'http://127.0.0.1:3368',VETHELP_API_BASE_URL:'http://127.0.0.1:3368',EXPO_PUBLIC_PRODUCT_DEMO:'true',EXPO_PUBLIC_AUTH_OTP_STUB:'true',EXPO_PUBLIC_AUTH_OTP_STUB_CODE:'246810',EXPO_NO_TELEMETRY:'1'}});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));child.on('exit',code=>process.exit(code??1));
