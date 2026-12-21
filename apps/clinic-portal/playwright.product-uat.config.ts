if(!/^synthetic_multiclinic_v4_r_[a-f0-9]{12}$/.test(process.env.SYNTHETIC_DATABASE_NAME||''))throw Error('Select an existing synthetic reset generation; no implicit retained-baseline mutations.');
import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./tests/product-uat',workers:1,retries:0,reporter:'list',outputDir:'../../dev/product-uat-01/results/browser',use:{baseURL:'http://127.0.0.1:3320',timezoneId:'Europe/Moscow',screenshot:'only-on-failure',trace:'off'}});
