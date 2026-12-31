---
title: "How to SSH Into a Linux Server: Keys, Config, Fixes"
description: "Use the Linux ssh command to connect to a server: user@host, custom ports, ed25519 keys, ~/.ssh/config aliases, enabling OpenSSH and fixing common errors."
h1: "How to SSH Into a Linux Server"
primary: "linux ssh command"
cluster: "Networking"
cxPrompt: "connect to the staging box"
related: "secure-linux-vps, linux-firewall-ufw, transfer-files-scp-rsync, check-open-ports-linux, find-ip-address-linux"
updated: 2026-12-23
---

Run `ssh` with a user name and the server's address or hostname. Add `-p` when the server listens on a port other than 22, and `-i` to pick a specific private key.

```bash
ssh deploy@203.0.113.10
ssh -p 2222 deploy@203.0.113.10
ssh -i ~/.ssh/id_ed25519 deploy@203.0.113.10
```

<!-- cx -->

## Log in with a key instead of a password

Create a key pair on **your own computer**, then copy the public half to the server. `ssh-copy-id` logs in once with your password and appends the key to `~/.ssh/authorized_keys` on the server.

```bash
ssh-keygen -t ed25519 -C "you@example.com"
ssh-copy-id deploy@203.0.113.10
ssh-copy-id -p 2222 deploy@203.0.113.10
```

Use the second `ssh-copy-id` form if SSH runs on a custom port. Set a passphrase when `ssh-keygen` asks; `ssh-agent` remembers it for your session. Once keys work, turn password logins off by following [How to secure a Linux VPS](/how-to/secure-linux-vps).

## Save hosts in ~/.ssh/config

Instead of typing addresses, ports and key paths every time, give each server a short alias:

```text
Host staging
    HostName 203.0.113.10
    User deploy
    Port 2222
    IdentityFile ~/.ssh/id_ed25519
```

```bash
chmod 600 ~/.ssh/config
ssh staging
```

The alias also works with `scp`, `rsync` and Git. See [Transfer files with scp and rsync](/how-to/transfer-files-scp-rsync).

| Option | What it sets |
|---|---|
| `Host` | The alias you type after `ssh` |
| `HostName` | The real address or DNS name |
| `User` | The remote user name |
| `Port` | The SSH port, if not 22 |
| `IdentityFile` | The private key to offer |

## Enable the SSH server on Ubuntu or Debian

If you can't connect at all, the server may not have OpenSSH installed. Run this on the server, from its console:

```bash
sudo apt install -y openssh-server
```

The two distributions start it differently:

- **Ubuntu 22.10 and newer**: SSH is socket-activated. `ssh.socket` listens on the port and starts `ssh.service` when a connection arrives, so check with `systemctl status ssh.socket`.
- **Debian**: `ssh.service` runs all the time. Check with `systemctl status ssh` and start it with `sudo systemctl enable --now ssh` if needed.

Then allow SSH through the firewall before you enable it, with `sudo ufw allow OpenSSH`. See [Linux firewall with UFW](/how-to/linux-firewall-ufw).

## Run one command on the server

Put the command after the host. It runs remotely, prints its output locally and closes the connection:

```bash
ssh staging 'df -h /'
ssh -t staging 'sudo systemctl restart nginx'
```

`-t` gives the command a terminal, which `sudo` needs to ask for a password.

## Host key warnings

On the first connection ssh asks you to confirm the server's fingerprint. Compare it with the one the server reports from its console:

```bash
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```

If ssh later says **REMOTE HOST IDENTIFICATION HAS CHANGED**, the key no longer matches what you saved. That is expected after a reinstall or when a new server reuses the address; otherwise treat it as a warning and check before connecting. Once you know the change is legitimate, remove the old entry:

```bash
ssh-keygen -R 203.0.113.10
```

For a server on a custom port, the saved entry includes the port:

```bash
ssh-keygen -R '[203.0.113.10]:2222'
```

## Debug a failing connection

`-v` prints each step: which config is read, which keys are offered and where it stops. Use `-vvv` for more detail.

```bash
ssh -v staging
```

## Common errors

**"Connection refused".** The address answered but nothing listens on that port. Check that the SSH server is installed and running and that you are using the right port.

**"Connection timed out".** Packets never reach the server: a firewall (UFW or your cloud provider's) blocks the port, or the address is wrong.

**"Permission denied (publickey)".** The server accepts keys only and none of yours is in that user's `authorized_keys`. Run `ssh -v` to see which keys were offered, and check the user name.

**"WARNING: UNPROTECTED PRIVATE KEY FILE!".** Your private key is readable by other users, so ssh refuses to use it. Fix it with `chmod 600 ~/.ssh/id_ed25519`.

## Frequently asked questions

### Why can't I log in as root with a password?

OpenSSH's default is `PermitRootLogin prohibit-password`, which allows root only with a key. Log in as a normal user and use `sudo` instead.

### Which key type should I use?

Use ed25519. The keys are short, fast and supported by every current OpenSSH release.

### How do I end an SSH session?

Type `exit` or press Ctrl+D. If the session is frozen, press Enter, then type `~.` to close it from your side.
