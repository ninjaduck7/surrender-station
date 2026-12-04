# 白旗留言簿

首页和回执页共用本仓库 `guestbook-data` 分支的 `comments.json`。游客通过 Worker 写入，网页按新到旧展示；不依赖 Issue、数据库或登录。每次发表产生一个提交。留言公开，不要填写隐私信息。维护人员编辑该文件即可从网页移除留言；历史 Git 提交仍保留旧版本。不要将数据分支合入 main。

## 开启发表

1. 在 GitHub 的 Developer settings → Fine-grained tokens 创建令牌。Repository access 只选 `ninjaduck7/surrender-station`，只授予 Contents: Read and write 和默认的 Metadata: Read。不需要 Issues 或 Workflows 权限。
2. 在仓库根目录运行 `sh guestbook/enable.sh`，在浏览器授权拥有 `zyf230822.workers.dev` 的 Cloudflare 账号。Wrangler 提示输入 secret 时在终端粘贴 GitHub 令牌。不要把令牌写入代码或发到聊天中。
3. 打开 Pages 网页发表留言，刷新另一页验证。若令牌过期，在此目录运行 `npx wrangler@4 secret put GH_CONTENTS_TOKEN` 更换。

Worker 不可用时，页面从公开仓库读取留言，暂停发表。每个 IP 每分钟限发两次（按边缘位置计数）；写入使用文件版本校验并重试并发冲突。文件接近 950 KiB 时应分卷归档并调整读取逻辑。
