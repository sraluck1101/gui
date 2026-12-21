import {storage,endpoint} from '../lib/store.js';
export default endpoint('GET',()=>({banco:storage,senha_do_organizador_configurada:!!process.env.ADMIN_PASSWORD}));
