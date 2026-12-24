---
title: "How to Change a Password in Linux"
description: "Change your own or another user's password on Ubuntu and Debian, force a change at next login, set expiry, lock accounts properly and enforce strong passwords."
h1: "How to Change a Password in Linux"
primary: "change password linux"
cluster: "Users & permissions"
cxPrompt: "change my password"
related: "list-users-linux, ssh-into-linux-server, linux-server-security-hardening, secure-linux-vps, sudo-root-linux"
updated: 2026-12-23
---

Change your own password with `passwd`, or another user's with `sudo passwd` and their user name:

```bash
passwd
sudo passwd alice
```

`passwd` asks for your current password first. With `sudo`, you set the new password for `alice` directly, without knowing the old one. Nothing is shown while you type.

<!-- cx -->

## Check an account's password status

Look before you change anything:

```bash
sudo passwd -S alice
sudo chage -l alice
```

In the `passwd -S` output, the second field is `P` (usable password), `L` (locked) or `NP` (no password). `chage -l` shows when the password was last changed, when it expires and when the account expires. You can run `chage -l` on your own account without `sudo`.

## Force a change at next login

After you set a temporary password for someone, make them choose their own the next time they log in:

```bash
sudo passwd alice
sudo passwd -e alice
```

`passwd -e` marks the password as expired. At the next login, the user is asked for the current password and then a new one.

## Password expiry with chage

| Task | Command |
|---|---|
| Show the current policy | `sudo chage -l alice` |
| Require a new password every 90 days | `sudo chage -M 90 alice` |
| Warn 14 days before expiry | `sudo chage -W 14 alice` |
| Remove the maximum age | `sudo chage -M -1 alice` |
| Expire the whole account on a date | `sudo chage -E 2027-06-30 alice` |

Defaults for new accounts come from `PASS_MAX_DAYS` and related settings in `/etc/login.defs`. Changing them there doesn't affect existing accounts.

## Lock and unlock an account

```bash
sudo passwd -l alice
```

To undo the lock later and restore the previous password:

```bash
sudo passwd -u alice
```

`passwd -l` disables password login only. If the user has an SSH key in `~/.ssh/authorized_keys`, they can still log in with it. To block every kind of login, expire the account instead:

```bash
sudo usermod --expiredate 1 alice
sudo chage -l alice
```

The `chage -l` line confirms the account now shows an expiry date in 1970. To restore access, clear the date:

```bash
sudo usermod --expiredate '' alice
```

Removing or renaming the user's `authorized_keys` file revokes key login only; password login still works if the account has a usable password. To remove access for good, delete the account.

## Set the root password

Ubuntu has no root password by default: root login is locked and administrators use `sudo`. Keep it that way unless you need a root password for console recovery. On Debian, the installer asks whether to set one.

```bash
sudo passwd root
```

Setting a root password doesn't enable root login over SSH; that is controlled separately by `PermitRootLogin` in the SSH server configuration.

## Enforce strong passwords

Install the password quality module:

```bash
sudo apt install libpam-pwquality
```

The package adds itself to the password rules in `/etc/pam.d/common-password`. Set the requirements in `/etc/security/pwquality.conf`:

```ini
minlen = 14
minclass = 3
```

That requires at least 14 characters drawn from three of the four classes (lower case, upper case, digits, symbols). The rules apply when users change their own password. When root sets a password, it sees a warning but the change goes through.

## Forgotten password

If you can still log in as another user with sudo rights, run `sudo passwd yourname`. If not:

- **Cloud server:** use your provider's web console or its password reset or rescue feature.
- **Physical machine or VM:** boot the recovery mode entry in the GRUB menu, get a root shell, run `mount -o remount,rw /`, then `passwd yourname`, and reboot.

## Common errors

**"Authentication token manipulation error".** The current password was wrong, or the root filesystem is read-only (common in recovery mode). Remount it with `mount -o remount,rw /` and try again.

**"passwd: You may not view or modify password information for alice".** Only root can change another user's password. Use `sudo passwd alice`.

**"BAD PASSWORD: The password is shorter than 14 characters".** The pwquality rules rejected it. Choose a longer password with more character types.

## Frequently asked questions

### Does changing my password log out my SSH sessions?

No. Existing sessions stay open and SSH keys keep working. List the user's processes with `pgrep -u alice -a`, end them with `sudo pkill -u alice`, and remove keys from `~/.ssh/authorized_keys` if the account is compromised.

### How do I change a password without being asked interactively?

Use `chpasswd`: `echo 'alice:NewPassword' | sudo chpasswd`. Typed like that, the password lands in your shell history; start the line with a space, which the default bash settings on Ubuntu and Debian leave out of history.

### Where are Linux passwords stored?

As salted hashes in `/etc/shadow`, which only root can read. `/etc/passwd` holds only an `x` in the password field.
