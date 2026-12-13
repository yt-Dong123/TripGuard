# 独立部署

本目录提供面向 Linux 公网服务器的 Docker Compose 与 Caddy 配置。浏览器访问同一个 HTTPS 地址，页面和 API 请求都由 TripGuard 服务处理。

1. 在仓库根目录使用 Node.js 22 或更新版本运行 `node scripts/build.mjs`。
2. 在 `deploy/` 中复制 `tripguard.env.example` 为 `tripguard.env`，设置 AgentArts 调用地址、Bearer Token 和高德 Web 服务 Key。可用 `chmod 600 tripguard.env` 限制文件的本机读取权限。
3. 将 `Caddyfile` 里的示例域名替换为实际子域名，设置该子域名的 DNS A 记录并开放 TCP 80 和 443。
4. 在 `deploy/` 中执行 `docker compose config --quiet` 和 `docker compose up -d`。Caddy 会为配置好的域名申请 HTTPS 证书。

这套配置为 Linux 使用主机网络。TripGuard 监听 `127.0.0.1:8787`，Caddy 处理公网 HTTPS。换网址时，可用站点的文件导出和导入功能迁移已有行程。
