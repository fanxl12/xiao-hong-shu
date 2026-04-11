/**
 * 接口 / SDK 调用失败时统一输出到微信开发者工具控制台，便于排查。
 * 禁止在此传入或打印密钥、Master Key、sessionToken、完整验证码等敏感字段。
 */

function logApiError(context, err, extra) {
  const message = (err && err.message) || (typeof err === 'string' ? err : '') || '未知错误';
  const raw = err && Object.prototype.hasOwnProperty.call(err, 'raw') ? err.raw : err;
  // 多参输出：避免仅传一个深层对象时，部分调试器里展开/过滤不直观
  console.error('[API]', context, message, raw);
  if (extra && typeof extra === 'object' && Object.keys(extra).length) {
    console.error('[API] extra', context, extra);
  }
  if (err && err.stack) {
    console.error('[API] stack', context, err.stack);
  }
}

module.exports = {
  logApiError
};
