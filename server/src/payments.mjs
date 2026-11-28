import fs from 'node:fs';
import crypto from 'node:crypto';

/**
 * 微信支付 v3 签名与回调解密 + 企业微信人工核销过渡适配层
 */
export function buildWechatV3AuthHeader({ mchId, certSerial, privateKeyPem, method, urlPath, body = '' }) {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const nonce = crypto.randomBytes(16).toString('hex');
  const message = `${method}\n${urlPath}\n${timestamp}\n${nonce}\n${body}\n`;
  const sign = crypto.createSign('RSA-SHA256');
  sign.update(message);
  const signature = sign.sign(privateKeyPem, 'base64');
  return `WECHATPAY2-SHA256-RSA2048 mchid="${mchId}",nonce_str="${nonce}",signature="${signature}",timestamp="${timestamp}",serial_no="${certSerial}"`;
}

/**
 * 解密微信支付 v3 回调通知 resource (AEAD_AES_256_GCM)
 */
export function decryptWechatV3Resource(resource, apiV3Key) {
  if (!apiV3Key || apiV3Key.length !== 32) {
    throw new Error('WECHAT_APIV3_KEY 必须为 32 字节');
  }
  const ciphertext = Buffer.from(resource.ciphertext, 'base64');
  const authTag = ciphertext.subarray(ciphertext.length - 16);
  const data = ciphertext.subarray(0, ciphertext.length - 16);
  const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(apiV3Key, 'utf8'), Buffer.from(resource.nonce, 'utf8'));
  if (resource.associated_data) {
    decipher.setAAD(Buffer.from(resource.associated_data, 'utf8'));
  }
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  return JSON.parse(decrypted);
}

export function createPaymentGateway(config) {
  const wp = config.wechatPay;
  const hasWechatConfig = Boolean(
    config.paymentMode === 'wechat_pay' &&
      wp.appId &&
      wp.mchId &&
      wp.apiV3Key &&
      wp.certSerial &&
      wp.privateKeyPath &&
      fs.existsSync(wp.privateKeyPath) &&
      wp.notifyUrl
  );

  return {
    mode: hasWechatConfig ? 'wechat_pay' : 'wecom_manual',

    async createCheckoutPayload({ orderId, description, amountCents }) {
      if (hasWechatConfig) {
        const privateKeyPem = fs.readFileSync(wp.privateKeyPath, 'utf8');
        const urlPath = '/v3/pay/transactions/native';
        const body = JSON.stringify({
          appid: wp.appId,
          mchid: wp.mchId,
          description,
          out_trade_no: orderId,
          notify_url: wp.notifyUrl,
          amount: { total: amountCents, currency: 'CNY' },
        });
        const auth = buildWechatV3AuthHeader({
          mchId: wp.mchId,
          certSerial: wp.certSerial,
          privateKeyPem,
          method: 'POST',
          urlPath,
          body,
        });
        const res = await fetch(`https://api.mch.weixin.qq.com${urlPath}`, {
          method: 'POST',
          headers: {
            Authorization: auth,
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'User-Agent': 'FengrenyuanServer/1.0',
          },
          body,
        });
        const data = await res.json();
        if (!res.ok || !data.code_url) {
          throw new Error(data.message || '微信支付统一下单失败');
        }
        return {
          channel: 'wechat_pay',
          codeUrl: data.code_url,
          instructions: '请使用微信扫一扫完成支付，支付成功后系统自动开通会员。',
        };
      }

      return {
        channel: 'wecom_manual',
        wecomContact: config.wecomContact,
        wecomQrUrl: config.wecomQrUrl,
        instructions: `当前为企业微信收款通道：请复制订单号 ${orderId} 发给风哥企业微信（${config.wecomContact}），核对付款后立即为你开通对应会员权益。`,
      };
    },

    decryptWebhook(body) {
      if (!wp.apiV3Key) throw new Error('尚未配置 WECHAT_APIV3_KEY');
      if (!body?.resource?.ciphertext) throw new Error('无效的微信回调报文');
      return decryptWechatV3Resource(body.resource, wp.apiV3Key);
    },
  };
}
