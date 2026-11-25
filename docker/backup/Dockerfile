FROM postgres:16-alpine
RUN apk add --no-cache tzdata
COPY --chmod=755 backup.sh /usr/local/bin/backup.sh
# 2:00 AM India time, every day (TZ is set in docker-compose.yml)
RUN echo '0 2 * * * /usr/local/bin/backup.sh > /proc/1/fd/1 2>&1' > /etc/crontabs/root
ENTRYPOINT []
CMD ["crond", "-f", "-l", "8"]
