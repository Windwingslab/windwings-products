import { createAppServer } from './server.mjs';

const { server, config } = createAppServer();

server.listen(config.port, config.host, () => {
  console.log(`✓ 风人院加密内容与会员后端已启动：http://${config.host}:${config.port}`);
  console.log(`  区域=${config.region} | 存储=${config.storageDriver} | 收款=${config.paymentMode} | 短信=${config.smsDriver}`);
  if (config.nodeEnv !== 'production' && config.adminPassword === 'Fengrenyuan@2026') {
    console.log('  [提示] 开发环境默认管理员：admin / Fengrenyuan@2026（上线生产前务必通过 ADMIN_PASSWORD 修改）');
  }
});
