---
title: "How to Add a User in Linux (adduser and useradd)"
description: "Add a user on Ubuntu or Debian with adduser, give them sudo and SSH key access, create service accounts, and avoid the useradd defaults that catch people out."
h1: "How to Add a User in Linux"
primary: "add user linux"
cluster: "Users & permissions"
cxPrompt: "create a user called alice with SSH access"
related: "add-user-to-group-linux, delete-user-linux, change-password-linux, sudo-root-linux"
updated: 2026-12-24
---

On Ubuntu and Debian, add a user with `adduser`. It creates the account, a home directory and a matching group, then asks for a password:

```bash
sudo adduser alice
```

Press Enter to skip the name and phone questions. Check the result:

```bash
id alice
```

<!-- cx -->

## adduser or useradd?

Both exist on Ubuntu and Debian, and their defaults are very different:

| | `adduser alice` | `useradd alice` |
|---|---|---|
| Home directory | Created | Not created |
| Login shell | `/bin/bash` | `/bin/sh` |
| Password | Asks for one | None, so password login is locked |
| Best for | People | Scripts that must also run on other distributions |

If you do use `useradd`, ask for the home directory and shell yourself, then set a password:

```bash
sudo useradd -m -s /bin/bash carol
sudo passwd carol
```

## Give the new user sudo access

Only do this for people who administer the machine, because `sudo` means full control:

```bash
sudo adduser alice sudo
```

The change applies the next time Alice logs in. See [How to Use sudo and root](/how-to/sudo-root-linux) for limiting someone to a single command, and [How to Add a User to a Group](/how-to/add-user-to-group-linux) for other groups.

## Let the user log in with an SSH key

Run these steps as the new user with `sudo -u alice`, not as root. Alice controls that folder, and root would follow any link placed in it. Create the `.ssh` directory:

```bash
sudo -u alice mkdir -p -m 700 /home/alice/.ssh
```

Add their **public** key, the line that ends in `.pub` on their computer. Replace the example key with theirs:

```bash
echo 'ssh-ed25519 AAAAC3example alice@laptop' | sudo -u alice tee -a /home/alice/.ssh/authorized_keys
```

Limit the permissions, because SSH ignores key files that other users can write to:

```bash
sudo -u alice chmod 600 /home/alice/.ssh/authorized_keys
```

If the user will only ever use a key, create the account without a password:

```bash
sudo adduser --disabled-password alice
```

Someone with no password can't answer a `sudo` password prompt, so set a password for anyone who needs `sudo`.

## Create an account for a service

An application should run under its own account that nobody can log in to:

```bash
sudo adduser --system --group --no-create-home myapp
getent passwd myapp
```

`--system` picks a low user ID and sets the shell to `/usr/sbin/nologin`. Use the account name in the `User=` line of a [systemd service](/how-to/systemctl-manage-services).

## Create a temporary account

For a contractor, set the date when the account stops working:

```bash
sudo adduser contractor
sudo chage -E 2027-03-31 contractor
sudo chage -l contractor
```

The last command shows the expiry date so you can confirm it.

## Common errors

**"The user 'alice' already exists".** The name is taken. Look at the existing account with `getent passwd alice` before you do anything else.

**"Please enter a username matching the regular expression".** Start the name with a lower-case letter, then use lower-case letters, digits, hyphens and underscores.

**"useradd: Permission denied" or "Only root may add a user".** Put `sudo` in front.

**The new user lands in `/` or sees a bare `$` prompt.** The account came from plain `useradd`. Create the home directory, closed to other users, and set the shell:

```bash
sudo mkhomedir_helper carol 0027
sudo usermod -s /bin/bash carol
```

## Frequently asked questions

### Where are the settings for new users?

`/etc/adduser.conf` holds the defaults for `adduser`, and files in `/etc/skel` are copied into every new home directory. On Ubuntu, new home directories have mode 750, so other users can't look inside.

### How do I check that the user was created?

Run `id alice` for the user ID and groups, or `getent passwd alice` for the home directory and shell. To see every account, read [How to List Users in Linux](/how-to/list-users-linux).

### How do I add a user without being asked any questions?

Use `sudo adduser --disabled-password --comment "" bob`. On Ubuntu 22.04 and Debian 11, the option is `--gecos ""` instead of `--comment ""`. The account can't log in with a password until you run `sudo passwd bob`.
