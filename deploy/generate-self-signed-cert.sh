#!/usr/bin/env bash
# Chứng chỉ tự ký cho lab (trình duyệt sẽ cảnh báo — chấp nhận rủi ro / Advanced).
set -e
sudo mkdir -p /etc/ssl/lab-tainang
sudo openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout /etc/ssl/lab-tainang/tainang.key \
  -out /etc/ssl/lab-tainang/tainang.crt \
  -subj "/CN=tainang-lab"
echo "Đã tạo: /etc/ssl/lab-tainang/tainang.crt và .key"
echo "Cấu hình Nginx: deploy/nginx-tainang-lab-https.conf"
