# 白旗游客留言

首页和回执页共用一个公开留言簿。页面从本仓库 Issue #1 读取最近五条评论。发表时，一个无数据库的 Cloudflare Worker 代访客向同一 Issue 添加评论；昵称不是经过验证的身份。评论立即公开，管理员在 #1 中删除不当留言。游客没有账号，不能自行编辑或撤回。不要关闭评论或锁定此 Issue。

## 首次启用

1. 在 GitHub 创建仅限此仓库的 fine-grained personal access token，授予 Issues: Read and write，不授予 Contents 写权限。建议用专用维护账号。令牌到期时在 Worker 中轮换。
2. 进入仓库的 `guestbook/` 目录，用能管理该 Worker 的 Cloudflare 账号登录并部署：

   ```sh
   npx wrangler@4 login
   npx wrangler@4 deploy
   npx wrangler@4 secret put GH_ISSUES_TOKEN
   ```

   最后一条命令在终端提示时粘贴令牌。不要将令牌写入仓库、Pages 脚本或聊天。配置中不需要数据库；限流绑定按访客 IP 在 Cloudflare 边缘限制每分钟两次提交，并非全球严格计数。
3. 把部署输出的 HTTPS 地址加上 `/comments`，填入 `assets/comments.js` 顶部的 `endpoint`，推送到 Pages 的 main 分支。若域名改变，同时更新 `wrangler.jsonc` 的 `SITE_ORIGIN` 并重新部署。
4. 从 Pages 首页发表一条留言，在 #1 和回执页确认可见。留空昵称应显示「访客」。回到 Issue 可以删除这条验收留言。

端点留空时不显示游客表单，仍可以用原有 GitHub 留言入口。Worker 故障时，读留言和领取回执不依赖 Worker，可从「查看全部留言」进入 GitHub。
