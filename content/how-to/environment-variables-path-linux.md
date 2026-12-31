---
title: "Linux Environment Variables and PATH: How to Set Them"
description: "Set environment variables in Linux for one command, your user or the whole system, add a folder to PATH, and pass variables to systemd services, cron and sudo."
h1: "How to Set Environment Variables and PATH in Linux"
primary: "linux environment variables"
cluster: "Shell & automation"
cxPrompt: "add ~/tools to my PATH permanently"
related: "bash-aliases-linux, bash-scripting-linux, systemctl-manage-services, cron-jobs-linux, edit-file-linux"
updated: 2026-12-24
---

Set a variable for your current terminal and the programs you start from it with `export`:

```bash
export EDITOR=nano
```

Show one variable, or all of them:

```bash
printenv EDITOR
printenv
```

The variable is gone when you close the terminal. To keep it, add the same `export` line to the end of `~/.profile` and log in again.

<!-- cx -->

## Where to set a variable

| You want it for | Put it in | Takes effect |
|---|---|---|
| One command | In front of it: `TZ=UTC date` | Right away |
| This terminal | `export NAME=value` | Right away |
| Your user, every login | `~/.profile` | Next login |
| Your interactive Bash terminals | `~/.bashrc` | Next terminal |
| All users | `/etc/environment` | Next login |
| One service | The service's systemd unit | After a restart |

Write `NAME=value` without spaces around the `=`, and quote values that contain spaces: `export GREETING="Good morning"`.

Without `export`, a variable stays inside your shell and the programs you start don't see it.

## Add a folder to your PATH

`PATH` is the list of folders where the shell looks for commands. Look at yours, one folder per line:

```bash
echo "$PATH" | tr ':' '\n'
```

Add a folder for this terminal and test it:

```bash
export PATH="$HOME/tools:$PATH"
```

If your command runs, make it permanent:

```bash
echo 'export PATH="$HOME/tools:$PATH"' >> ~/.profile
```

Keep the single quotes, so that `$PATH` is filled in at login instead of now. Always include `$PATH` in the new value. Leaving it out hides nearly every command.

Folders at the front win. Put yours at the end, as `"$PATH:$HOME/tools"`, if it shouldn't replace system commands of the same name.

On Ubuntu and Debian, `~/.profile` already adds `~/.local/bin` and `~/bin` if those folders exist when you log in. Putting your programs in one of them can save you the edit.

## Set a variable for all users

Edit `/etc/environment`:

```bash
sudoedit /etc/environment
```

Add plain `NAME=value` lines:

```text
http_proxy=http://proxy.example.com:3128
```

This file isn't a shell script. Don't write `export`, and don't refer to other variables: `$PATH` isn't filled in. If you need shell syntax, create a file that ends in `.sh` in `/etc/profile.d/`, which login shells read.

## Set a variable for a systemd service

Services don't read `~/.profile` or `/etc/environment`. Create an override for the unit:

```bash
sudo systemctl edit myapp
```

Add the variables in the editor that opens:

```ini
[Service]
Environment=LOG_LEVEL=info
EnvironmentFile=/etc/myapp/env
```

Create `/etc/myapp/env` before you continue, or leave that line out. A service whose `EnvironmentFile` is missing won't start. Then restart the service:

```bash
sudo systemctl restart myapp
```

Check which variables the running process has. This prints only the names, so no secrets end up on your screen:

```bash
sudo cat /proc/$(systemctl show -p MainPID --value myapp)/environ | tr '\0' '\n' | cut -d= -f1
```

`systemctl show myapp -p Environment` isn't enough. It shows what the unit file sets, not what was loaded from the `EnvironmentFile`.

`Environment=` values are visible to every user on the machine. Put secrets in the `EnvironmentFile`, owned by root with mode 600.

## Variables with sudo and cron

`sudo` removes most of your variables and uses its own `PATH`. Pass the ones you need by name:

```bash
sudo --preserve-env=http_proxy apt update
```

Write `http_proxy` in lowercase. APT and `curl` ignore `HTTP_PROXY`.

Cron jobs start with very few variables and a short `PATH`. Set what you need at the top of the crontab, or use full paths. See [How to Schedule Jobs with Cron](/how-to/cron-jobs-linux).

## Remove a variable

```bash
unset EDITOR
```

This affects the current terminal only. If the variable comes back, find the file that sets it:

```bash
grep -n EDITOR ~/.profile ~/.bashrc ~/.bash_profile /etc/environment /etc/profile.d/*.sh 2>/dev/null
```

## Common problems

**"command not found" for nearly everything.** You overwrote `PATH`. Restore it for this terminal, then correct the file you edited:

```bash
export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
```

**The change in `~/.profile` has no effect.** Log out completely and back in. Opening a new terminal window isn't enough on a desktop. If you have a `~/.bash_profile`, Bash reads that and skips `~/.profile`.

**The variable is set, but the program doesn't see it.** You probably left out `export`. `declare -p NAME` shows `declare -x` for exported variables.

**The old program still runs after a `PATH` change.** Bash remembers where it found commands. Clear that with `hash -r`, then check with `type -a program`.

## Frequently asked questions

### What is the difference between a shell variable and an environment variable?

A shell variable exists only in your current shell. An environment variable has been exported, so programs started from the shell receive a copy. Changes they make don't come back to your shell.

### Should I use .bashrc or .profile?

Use `~/.profile` for environment variables, because it's read once at login and also applies to desktop programs on most setups. Use `~/.bashrc` for aliases, functions and prompt settings.

### Is it safe to keep passwords in environment variables?

It's better than keeping them in code, but not fully private. Root and processes of the same user can read them, and they can end up in crash reports. Use a file that only the service can read, or a secrets manager.
