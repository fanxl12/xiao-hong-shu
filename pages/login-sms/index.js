const bmobSms = require('../../utils/bmob-sms.js');
const { logApiError } = require('../../utils/log-api-error.js');

const CN_MOBILE = /^1\d{10}$/;

Page({
  data: {
    phone: '',
    smsCode: '',
    agreed: false,
    countdown: 0,
    logging: false
  },

  _timer: null,

  onUnload() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
  },

  onPhoneInput(e) {
    this.setData({ phone: (e.detail.value || '').replace(/\D/g, '').slice(0, 11) });
  },

  onCodeInput(e) {
    this.setData({ smsCode: (e.detail.value || '').replace(/\D/g, '').slice(0, 6) });
  },

  onToggleAgree() {
    this.setData({ agreed: !this.data.agreed });
  },

  onTapAgreement(e) {
    const type = e.currentTarget.dataset.type;
    const titles = {
      user: '用户协议',
      privacy: '隐私政策',
      teen: '儿童/青少年个人信息保护规则'
    };
    wx.showToast({
      title: `请配置「${titles[type] || '协议'}」页面或链接`,
      icon: 'none'
    });
  },

  _startCountdown(sec) {
    if (this._timer) {
      clearInterval(this._timer);
    }
    this.setData({ countdown: sec });
    this._timer = setInterval(() => {
      const next = this.data.countdown - 1;
      if (next <= 0) {
        clearInterval(this._timer);
        this._timer = null;
        this.setData({ countdown: 0 });
        return;
      }
      this.setData({ countdown: next });
    }, 1000);
  },

  async onSendSms() {
    if (this.data.countdown > 0) return;
    if (!this.data.agreed) {
      wx.showToast({ title: '请先阅读并同意相关协议', icon: 'none' });
      return;
    }
    const phone = this.data.phone.trim();
    if (!CN_MOBILE.test(phone)) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '发送中', mask: true });
    try {
      await bmobSms.requestSmsCode(phone);
      wx.hideLoading();
      wx.showToast({ title: '验证码已发送', icon: 'success' });
      this._startCountdown(60);
    } catch (err) {
      wx.hideLoading();
      logApiError('pages/login-sms.onSendSms', err);
      wx.showToast({
        title: (err && err.message) || '发送失败',
        icon: 'none'
      });
    }
  },

  async onLogin() {
    if (!this.data.agreed) {
      wx.showToast({ title: '请先阅读并同意相关协议', icon: 'none' });
      return;
    }
    const phone = this.data.phone.trim();
    const smsCode = this.data.smsCode.trim();
    if (!CN_MOBILE.test(phone)) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' });
      return;
    }
    if (smsCode.length !== 6) {
      wx.showToast({ title: '请输入6位验证码', icon: 'none' });
      return;
    }
    this.setData({ logging: true });
    wx.showLoading({ title: '登录中', mask: true });
    try {
      const user = await bmobSms.signOrLoginByMobileSms(phone, smsCode);
      bmobSms.persistBmobUser(user);
      const app = getApp();
      if (app.globalData) {
        app.globalData.userInfo = {
          objectId: user.objectId,
          mobilePhoneNumber: user.mobilePhoneNumber,
          username: user.username
        };
      }
      wx.hideLoading();
      wx.showToast({ title: '登录成功', icon: 'success' });
      setTimeout(() => {
        const pages = getCurrentPages();
        if (pages.length > 1) {
          wx.navigateBack();
        } else {
          wx.reLaunch({ url: '/pages/index/index' });
        }
      }, 400);
    } catch (err) {
      wx.hideLoading();
      logApiError('pages/login-sms.onLogin', err);
      wx.showToast({
        title: (err && err.message) || '登录失败',
        icon: 'none'
      });
    } finally {
      this.setData({ logging: false });
    }
  }
});
