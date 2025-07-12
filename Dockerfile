FROM alpine:3.20

# Install gh CLI, jq, and curl
RUN apk add --no-cache curl jq && \
    curl -fsSL https://github.com/cli/cli/releases/download/v2.49.0/gh_2.49.0_linux_amd64.tar.gz | tar -xz -C /tmp && \
    mv /tmp/gh_2.49.0_linux_amd64/bin/gh /usr/local/bin/gh && \
    rm -rf /tmp/gh_2.49.0_linux_amd64

WORKDIR /app
COPY entrypoint.sh ./
RUN chmod +x entrypoint.sh

ENTRYPOINT ["/app/entrypoint.sh"]
