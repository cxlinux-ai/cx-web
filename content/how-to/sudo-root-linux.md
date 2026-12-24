---
title: "How to Use sudo and Root in Linux Safely"
description: "Run commands as root with sudo, open a root shell, edit sudoers with visudo, fix 'not in the sudoers file', and see what sudo-rs changes on Ubuntu 26.04."
h1: "How to Use sudo and Root in Linux"
primary: "linux sudo command"
cluster: "Users & permissions"
cxPrompt: "let alice restart nginx without full root"
related: "add-user-to-group-linux, add-user-linux, change-password-linux, linux-server-security-hardening"
updated: 2026-12-24
---

Put `sudo` in front of a command to run it as root, the administrator account. For example, refresh the package lists:

```bash
sudo apt update
```

Enter **your own** password, not root's. To see what you're allowed to run:

```bash
sudo -l
```

<!-- cx -->

## Common ways to use sudo

| Task | Command |
|---|---|
| Run one command as root | `sudo systemctl restart nginx` |
| Open a root shell | `sudo -i` |
| Leave the root shell | `exit` |
| Run a command as another user | `sudo -u postgres psql` |
| Edit a protected file | `sudoedit /etc/hosts` |
| Repeat the last command with sudo | `sudo !!` |
| Forget the cached password now | `sudo -k` |

By default, `sudo` remembers your password for 15 minutes in the same terminal.

Prefer one command at a time over a root shell. Each `sudo` command is written to the system log with your name, and a typo affects one command instead of a whole session. Read the log with:

```bash
sudo journalctl -t sudo --since today
```

## Write to a protected file

This fails, because your own shell opens the file before `sudo` starts:

```bash
sudo echo '203.0.113.10 staging' >> /etc/hosts
```

Let `tee` do the writing instead. `-a` appends; without it, `tee` replaces the whole file:

```bash
echo '203.0.113.10 staging' | sudo tee -a /etc/hosts
```

## Give a user sudo access

Members of the `sudo` group can run anything as root:

```bash
sudo adduser alice sudo
```

Alice needs to log in again before it works.

## Allow only one command

For a deploy account that restarts one service, write a narrow rule. Always use `visudo`, which checks the syntax before saving. A broken sudoers file can lock everyone out of `sudo`:

```bash
sudo visudo -f /etc/sudoers.d/deploy
```

Add this line, with the full path to the command:

```text
deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart nginx
```

Check what the account can do now:

```bash
sudo -l -U deploy
```

Keep dots out of the file name, because `sudo` skips files in `/etc/sudoers.d` that contain one. Don't allow programs that can open a shell or write any file, such as `vim`, `less`, `find` or `tar`. They amount to full root access.

## What changed in Ubuntu 26.04

Ubuntu 25.10 and 26.04 use `sudo-rs`, a rewrite of `sudo` in Rust. Everyday commands and the sudoers file work the same. The differences you may notice:

- The prompt reads `[sudo: authenticate] Password:`, and typing shows asterisks.
- `sudo -E` is ignored with a warning. Name the variables instead: `sudo --preserve-env=HTTP_PROXY command`.
- Session recording and LDAP sudoers rules aren't supported.
- If you have no sudo rights, the message is `I'm sorry alice. I'm afraid I can't do that`.

`sudo --version` tells you which one you have. The original is still installed as `sudo.ws` on standard installs.

## Common errors

**"alice is not in the sudoers file".** The account has no sudo rights. An administrator has to add it to the `sudo` group.

**"sudo: command not found" on Debian.** If you set a root password during installation, Debian leaves `sudo` out. Become root with `su -`, using the root password, then run:

```bash
apt install sudo
adduser alice sudo
```

**"sudo: unable to resolve host".** The machine's name is missing from `/etc/hosts`. Add it to the `127.0.1.1` line. Your command normally still runs.

**"command not found" with sudo, although the program works without it.** `sudo` uses its own fixed `PATH`. Give the full path, which `command -v program` prints.

**An alias or `cd` doesn't work with sudo.** Both belong to your shell and aren't programs. For a directory only root can read, use `sudo ls /path`, or open a root shell.

## Frequently asked questions

### What is the difference between sudo and su?

`sudo` runs one command as root with your own password. `su -` switches to the root account and needs root's password, which Ubuntu doesn't set by default. Use `sudo -i` when you need a root shell.

### What is the root password on Ubuntu?

There isn't one. Ubuntu locks the root password and expects you to use `sudo`. You can set one with `sudo passwd root`, but few systems need it.

### Is it safe to log in as root over SSH?

Avoid it. Log in as yourself and use `sudo`, so the logs show who did what. [How to Secure a Linux VPS](/how-to/secure-linux-vps) shows how to turn root login off.
