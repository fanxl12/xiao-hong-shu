/**
 * 短信登录：走本地 Bmob hydrogen-js-sdk（utils/Bmob-2.5.30.min.js）
 * 在 app.js 中完成 require、wx.Bmob 挂载与 Bmob.initialize 后使用本模块。
 * 初始化参数与官方文档一致：Bmob.initialize("Application ID", "REST API Key") 或 Secret Key + API 安全码。
 */

const { logApiError } = require('./log-api-error.js');

function getBmob() {
  if (!wx.Bmob) {
    const err = new Error('wx.Bmob 未就绪，请在 app.js 中引入 SDK 并赋值 wx.Bmob 后执行 initialize');
    logApiError('bmobSms.getBmob', err);
    throw err;
  }
  return wx.Bmob;
}

function normalizeSdkError(err) {
  if (!err || typeof err === 'string') return new Error(err || '请求失败');
  const msg =
    err.error ||
    err.message ||
    (err.data && err.data.error) ||
    (err.response && err.response.data && err.response.data.error);
  const e = new Error(typeof msg === 'string' ? msg : '请求失败');
  e.raw = err;
  return e;
}

function wrap(p, context) {
  return Promise.resolve(p).catch((err) => {
    const normalized = normalizeSdkError(err);
    logApiError(context, normalized);
    throw normalized;
  });
}

/** 请求短信验证码（SDK：Bmob.requestSmsCode） */
function requestSmsCode(mobilePhoneNumber) {
  return wrap(getBmob().requestSmsCode({ mobilePhoneNumber }), 'bmobSms.requestSmsCode');
}

/**
 * 手机号 + 验证码一键登录/注册。
 * 本地 Bmob-2.5.30.min.js 中 signOrLoginByMobilePhone 实际走 GET /1/login，易返回 101（username or password incorrect）。
 * 与 Bmob REST「手机号一键注册或登录」一致，应使用 POST /1/users；SDK 对应为 User.register({ mobilePhoneNumber, smsCode })。
 */
function signOrLoginByMobileSms(mobilePhoneNumber, smsCode) {
  const phoneStr = String(mobilePhoneNumber).replace(/\D/g, '').trim();
  const codeStr = String(smsCode).trim();
  if (!/^1\d{10}$/.test(phoneStr) || codeStr.length < 4) {
    const err = new Error('手机号或验证码格式不正确');
    logApiError('bmobSms.signOrLoginByMobileSms', err, { phoneLen: phoneStr.length, codeLen: codeStr.length });
    return Promise.reject(err);
  }
  return wrap(
    getBmob().User.register({ mobilePhoneNumber: phoneStr, smsCode: codeStr }),
    'bmobSms.signOrLoginByMobileSms'
  );
}

function pickUserField(user, key) {
  if (user == null) return undefined;
  if (user[key] != null) return user[key];
  if (typeof user.get === 'function') {
    try {
      const v = user.get(key);
      if (v != null) return v;
    } catch (e) {
      /* ignore */
    }
  }
  const attrs = user.attributes;
  if (attrs && attrs[key] != null) return attrs[key];
  return undefined;
}

function persistBmobUser(user) {
  if (!user) return;
  const sessionToken = pickUserField(user, 'sessionToken');
  const objectId = pickUserField(user, 'objectId');
  if (!sessionToken || !objectId) return;
  try {
    const plain = typeof user.toJSON === 'function' ? user.toJSON() : user;
    wx.setStorageSync('bmob', JSON.stringify(plain));
  } catch (e) {
    logApiError('bmobSms.persistBmobUser.syncBmob', e);
  }
  wx.setStorageSync('bmobUser', {
    objectId,
    sessionToken,
    username: pickUserField(user, 'username'),
    mobilePhoneNumber: pickUserField(user, 'mobilePhoneNumber'),
    mobilePhoneVerified: pickUserField(user, 'mobilePhoneVerified'),
    createdAt: pickUserField(user, 'createdAt'),
    updatedAt: pickUserField(user, 'updatedAt')
  });
}

function getStoredBmobUser() {
  return wx.getStorageSync('bmobUser') || null;
}

function clearBmobUser() {
  wx.removeStorageSync('bmobUser');
  try {
    wx.removeStorageSync('bmob');
  } catch (e) {
    /* ignore */
  }
}

module.exports = {
  requestSmsCode,
  signOrLoginByMobileSms,
  persistBmobUser,
  getStoredBmobUser,
  clearBmobUser
};
