// app.js
const Bmob = require('./utils/Bmob-2.5.30.min.js')

/**
 * hydrogen-js-sdk（2.x）请求头使用 X-Bmob-Secret-Key，与旧版「Application ID + REST」不完全等同。
 * 若报错「secret Key 找不到对应的应用」：
 * 1）第一项须填控制台「应用密钥 / Secret Key」，不要用错成 REST Key 或其它字段；
 * 2）第二项须填「API 安全码」（应用设置 → 安全验证 中自行设置），不是 REST API Key；
 * 3）bmobServerURL 须与本应用在控制台显示的 REST 服务器域名一致（如 bmobcloud 与 bmobapp 不要混用）。
 */
function initBmobFromGlobalData(Bmob, g) {
  const secretKey = (g.bmobSecretKey || g.bmobApplicationId || '').trim()
  const securityCode = (
    g.bmobApiSecurityCode ||
    g.bmobSecurityCode ||
    g.bmobRestApiKey ||
    ''
  ).trim()
  if (!secretKey || !securityCode) {
    return
  }
  if (g.bmobServerURL) {
    Bmob.domain(String(g.bmobServerURL).replace(/\/$/, ''))
  }
  if (g.bmobMasterKey) {
    Bmob.initialize(secretKey, securityCode, String(g.bmobMasterKey).trim())
  } else {
    Bmob.initialize(secretKey, securityCode)
  }
}

App({
  onLaunch() {
    wx.Bmob = Bmob
    initBmobFromGlobalData(Bmob, this.globalData)

    // 展示本地存储能力
    const logs = wx.getStorageSync('logs') || []
    logs.unshift(Date.now())
    wx.setStorageSync('logs', logs)

    // 登录
    wx.login({
      success: res => {
        // 发送 res.code 到后台换取 openId, sessionKey, unionId
      }
    })
  },
  globalData: {
    userInfo: null,
    /** 2.x 推荐：控制台「Secret Key」（将作为 X-Bmob-Secret-Key） */
    bmobSecretKey: 'bda14bcc39cefa9b',
    /** 2.x 推荐：控制台「安全验证」里配置的 API 安全码（不是 REST API Key） */
    bmobApiSecurityCode: 'fxl1964645988',
    /**
     * 兼容旧文档命名（仍映射到 initialize 第一、二参）。
     * 若已配置 bmobSecretKey / bmobApiSecurityCode，可留空这两项。
     */
    bmobApplicationId: 'a8d407872e22ccb96d137b62d2f6019f',
    bmobRestApiKey: 'b5cbdbdce4cdb92c624ce46d4aa50617',
    /**
     * 切勿在正式版小程序中填写 Master Key。仅本地调试且确有需要时再填。
     */
    bmobMasterKey: '',
    /** 与本应用控制台完全一致的 REST 根地址，如 https://api.bmobcloud.com 或控制台给出的域名 */
    bmobServerURL: ''
  }
})
