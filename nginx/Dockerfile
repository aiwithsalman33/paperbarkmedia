FROM nginx:1.28-alpine
RUN apk add --no-cache openssl
COPY security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY default.conf /etc/nginx/templates/default.conf.template
COPY --chmod=755 certs.sh /docker-entrypoint.d/05-certs.sh
