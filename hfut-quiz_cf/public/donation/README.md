# Qbank 自愿赞助收款码

将维护者本人生成的静态收款码图片放在此目录：

- `wechat-pay.png`：微信收款码
- `alipay.png`：支付宝收款码

建议使用清晰、未裁切的正方形 PNG 图片。不要提交带有付款金额限制、临时有效期或非本人收款账户的二维码。

图片添加后，还需要在 `src/components/layout/DonationModal.jsx` 中将 `DONATION_QR_CODES` 对应字段设置为：

```js
wechat: '/donation/wechat-pay.png',
alipay: '/donation/alipay.png',
```

本功能仅展示静态收款码，不接入支付 API，不收集捐款人信息或付款金额。
