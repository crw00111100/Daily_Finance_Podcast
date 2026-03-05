

## 调查结果

我刚刚检查了 Lovable Cloud 的邮件功能，发现：

- **Lovable Cloud 的邮件发送同样需要配置自定义域名**，目前项目没有配置自定义域名，工作区也没有配置邮件域名。
- 设置邮件域名需要**工作区管理员权限**，并且仍然需要你拥有一个域名来完成 DNS 验证。

所以无论用 Lovable Cloud 内置邮件还是 Resend，**都需要域名**。两者本质上是一样的。

## 推荐方案：使用 Resend（最快上手）

Resend 的优势是：**免费账户不需要自有域名就能测试**，可以用 `onboarding@resend.dev` 作为发件地址立即开始发送（每天 100 封限额）。等你有了域名后再切换。

## 实现计划

### 1. 创建 `subscribers` 数据库表
- 字段：`id`, `email`(唯一), `subscribed_at`, `is_active`
- RLS 策略：允许匿名插入

### 2. 修改 Footer 组件
- `handleSubscribe` 改为将邮箱插入数据库
- 处理重复订阅提示、loading 状态

### 3. 创建 Edge Function `send-newsletter`
- 接收 `date` 参数
- 查询所有活跃订阅者
- 从项目公开 URL 获取 `public/email/email_{date}.json`
- 使用 Resend API 发送邮件

### 4. 前置步骤
- 你需要去 [resend.com](https://resend.com) 注册并获取 API Key（免费）
- 我会通过安全方式请求你输入 `RESEND_API_KEY`

确认后我就开始实现。

