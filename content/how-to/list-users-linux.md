---
title: "How to List Users in Linux (Ubuntu & Debian)"
description: "List every user account on a Linux server, show only real human users, see who is logged in now, and check group and sudo membership on Ubuntu and Debian."
h1: "How to List Users in Linux"
primary: "show users linux"
cluster: "Users & permissions"
cxPrompt: "who has accounts on this server"
related: "change-password-linux, linux-server-security-hardening, secure-linux-vps, ssh-into-linux-server, add-user-linux, delete-user-linux"
updated: 2026-12-23
---

List every account name on the system, then only the human accounts:

```bash
getent passwd | cut -d: -f1
getent passwd | awk -F: '$3>=1000 && $3<=60000 {print $1}'
```

Accounts with a user ID (UID) below 1000 are system accounts created by packages. Regular users get UIDs from 1000 to 60000 by default (`UID_MIN` and `UID_MAX` in `/etc/login.defs`); higher IDs belong to `nobody` (65534) and systemd's dynamic service accounts.

<!-- cx -->

## All accounts: getent and /etc/passwd

```bash
getent passwd
cut -d: -f1 /etc/passwd
```

`getent passwd` asks the system's account database, so it can also show users from LDAP, Active Directory or SSSD. Directory users appear in the full list only if the provider allows enumeration, which SSSD disables by default; a named lookup such as `getent passwd alice` works either way. Reading `/etc/passwd` directly shows only local accounts. For one user, run `getent passwd alice`.

## What the fields in /etc/passwd mean

Each line has seven fields separated by colons, for example `alice:x:1000:1000:Alice Smith:/home/alice:/bin/bash`.

| Field | Example | Meaning |
|---|---|---|
| 1 | `alice` | User name |
| 2 | `x` | Password placeholder; the hash is in `/etc/shadow` |
| 3 | `1000` | User ID (UID) |
| 4 | `1000` | Primary group ID (GID) |
| 5 | `Alice Smith` | Full name or comment (GECOS) |
| 6 | `/home/alice` | Home directory |
| 7 | `/bin/bash` | Login shell |

A shell of `/usr/sbin/nologin` or `/bin/false` means the account can't open an interactive shell, which is normal for service accounts. The UID range for human users comes from `UID_MIN` and `UID_MAX` in `/etc/login.defs` (1000 and 60000 by default).

## Human users and accounts that can log in

```bash
getent passwd | awk -F: '$3>=1000 && $3<=60000 {print $1, $6, $7}'
grep -vE 'nologin|/bin/false' /etc/passwd
lslogins -u
```

The first line prints name, home directory and shell for each human account. The second lists local accounts with a real login shell. `lslogins -u` prints user accounts in a table; run `sudo lslogins alice` for one account's details, including password status.

For a security review, also check which accounts have UID 0, which gives full root rights. Only `root` should appear:

```bash
awk -F: '$3==0 {print $1}' /etc/passwd
```

## Who is logged in now

| Command | Shows |
|---|---|
| `who` | Logged-in users, their terminal and login time |
| `w` | The same, plus idle time and what each user is running |
| `users` | Just the names, on one line |
| `whoami` | The user you are running as |

SSH sessions show up here with the address they came from. To see failed or past logins, look at the authentication log; see [logs with journalctl](/how-to/linux-logs-journalctl).

## Groups and sudo access

```bash
id alice
groups alice
getent group sudo
```

`id` prints a user's UID, primary group and every group they belong to. `getent group sudo` lists members of the `sudo` group, which on Ubuntu and Debian can run commands as root. On Debian, if you set a root password during installation, the first user is not added to `sudo` automatically.

To list every group on the system, run `getent group | cut -d: -f1`.

## Add a user

```bash
sudo adduser alice
sudo usermod -aG sudo alice
```

`adduser` creates the account and home directory and asks for a password. The second line grants sudo rights; leave it out for ordinary users. The `-a` matters: without it, `usermod -G` replaces the user's other groups. To set or reset a password later, see [change a password](/how-to/change-password-linux).

## Common errors

**"getent: command not found".** Rare, but on minimal containers read the file instead: `cut -d: -f1 /etc/passwd`.

**A user is missing from /etc/passwd but can log in.** The account comes from a directory service such as LDAP or SSSD. Use `getent passwd username`, which includes those sources.

**"Permission denied" reading /etc/shadow.** Only root can read password hashes. Use `sudo`, or `sudo passwd -S alice` for one account's password status.

## Frequently asked questions

### How do I count the users on a server?

`getent passwd | awk -F: '$3>=1000 && $3<=60000' | wc -l` counts human accounts. Drop the `awk` step to count every account, including system ones.

### What are all these users I didn't create?

Accounts like `www-data`, `systemd-network` and `syslog` are created by packages so their services run with limited rights. They have UIDs below 1000 and usually a `nologin` shell; don't delete them.

### How do I see which users have sudo rights?

Run `getent group sudo`, then check for extra rules with `sudo grep -r . /etc/sudoers.d/` and `sudo grep -v '^#' /etc/sudoers`, since sudo access can also be granted per user there.
