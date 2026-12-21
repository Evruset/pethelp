import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./tests/component/clinical-ux-state',testMatch:'*.spec.ts',fullyParallel:false,workers:1,timeout:15000,retries:0,outputDir:'test-results/clinical-ux-state',reporter:[['list']],use:{browserName:'chromium',channel:'chrome',headless:true,screenshot:'off',trace:'off',video:'off'}});
