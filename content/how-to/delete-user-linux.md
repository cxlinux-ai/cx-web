---
title: "How to Delete a User in Linux (deluser, userdel)"
description: "Delete a user on Ubuntu or Debian safely: lock the account, stop its processes, back up the home directory, then remove it with deluser and find leftover files."
h1: "How to Delete a User in Linux"
primary: "delete user linux"
cluster: "Users & permissions"
cxPrompt: "remove alice's account but keep a backup of the home folder"
related: "add-user-linux, list-users-linux, linux-backups, linux-server-security-hardening"
updated: 2026-12-24
---

First, look at the account and what it's running:

```bash
id alice
ps -u alice
```

If that's the right account, delete it and keep the home directory:

```bash
sudo deluser alice
```

Deleting an account can't be undone. On a server that matters, follow the steps below, which back up the files first.

<!-- cx -->

## Delete a user safely, step by step

**Lock the account** so nobody can log in while you work. This blocks SSH keys as well as passwords:

```bash
sudo usermod --expiredate 1 alice
```

**Check for scheduled jobs and running processes** that something else may depend on:

```bash
sudo crontab -u alice -l
ps -u alice -o pid,etime,cmd
```

**Stop the user's sessions and processes:**

```bash
sudo loginctl terminate-user alice
```

A message that the user isn't logged in is fine. If `ps -u alice` still lists anything, end it with `sudo pkill -u alice`.

**Find the home directory.** It's the sixth field, and it isn't always `/home/alice`:

```bash
getent passwd alice
```

**Back it up.** `-C` takes the parent folder, so for `/home/staff/alice` use `-C /home/staff alice`:

```bash
sudo tar -czf /root/alice-home.tar.gz -C /home alice
```

If `tar` reports an error, fix it and run it again. Then read the whole archive to check it:

```bash
sudo tar -tzf /root/alice-home.tar.gz > /dev/null && echo "Archive is readable"
```

**Delete the account and the home directory.** Only do this once both backup steps finish without errors:

```bash
sudo deluser --remove-home alice
```

## deluser or userdel?

| Command | Effect |
|---|---|
| `sudo deluser alice` | Removes the account, keeps the files |
| `sudo deluser --remove-home alice` | Also deletes the home directory and mail |
| `sudo userdel alice` | Same as plain `deluser`, on any distribution |
| `sudo userdel -r alice` | Also deletes the home directory and mail |

`deluser` is the Debian and Ubuntu tool. It also removes the user's crontab. On a minimal install, `--remove-home` may ask you to install `perl` first.

Avoid `deluser --remove-all-files`. It deletes every file the user owns anywhere on the system, which can include shared project data.

## Find files the user left behind

Files outside the home directory stay on disk. Search **before** you delete the account:

```bash
sudo find / -xdev -user alice -not -path '/home/alice/*'
```

Use the home directory that `getent` showed.

`-xdev` stays on one filesystem, so repeat the search for other mounted drives, such as `/data`.

After the account is gone, its files show a number instead of a name. Find those with:

```bash
sudo find / -xdev -nouser
```

Give them to someone else with [chown](/how-to/chown-change-owner-linux). Don't leave them: Linux can reuse the old user ID for a new account, and that account would then own the files.

## Remove the rest of their access

Deleting the account doesn't touch these:

- **sudo rules:** look for the name with `sudo grep -r alice /etc/sudoers /etc/sudoers.d`.
- **Shared accounts:** remove their public key from `authorized_keys` files of accounts such as `deploy` or `root`.
- **Application logins:** databases, dashboards and cloud consoles have their own users.
- **Shared passwords and API keys:** change any that the person knew.

## Common errors

**"userdel: user alice is currently used by process 1234".** The user is logged in or running something. Check with `ps -u alice`, stop those processes, and try again.

**"crontab: no crontab for alice"** or **"no crontab for alice".** Nothing is wrong. The user has no scheduled jobs.

**"In order to use the --remove-home ... features, you need to install the 'perl' package".** Run `sudo apt install perl`, or use `sudo userdel -r alice`.

## Frequently asked questions

### Should I delete or disable an account?

Disable it first when you aren't sure. `sudo usermod --expiredate 1 alice` blocks every login and keeps the account, files and jobs in place. Restore access with `sudo usermod --expiredate '' alice`.

### Does deleting a user delete their files?

Not by default. `deluser` and `userdel` leave the home directory in `/home` unless you add `--remove-home` or `-r`. Files elsewhere on the system stay in both cases.

### Can I delete the user I'm logged in as?

No. Log in as another administrator first. Before you delete the last account with sudo rights, make sure that a different one works.
