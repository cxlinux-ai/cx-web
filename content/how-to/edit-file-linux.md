---
title: "How to Edit a File in Linux with nano and vim"
description: "Edit files in the Linux terminal with nano or vim: open, search, save and quit, edit system files safely with sudoedit, undo mistakes and set a default editor."
h1: "How to Edit a File in Linux (nano and vim)"
primary: "linux edit file"
cluster: "Search & text"
cxPrompt: "change the port in this config file"
related: "view-file-linux, grep-search-text-linux, chmod-file-permissions-linux, linux-commands-cheat-sheet"
updated: 2026-12-24
---

Open a file in `nano`, the easiest terminal editor. If the file doesn't exist, it's created when you save:

```bash
nano notes.txt
```

Type your changes, then press `Ctrl+O` and `Enter` to save, and `Ctrl+X` to exit.

For a file that belongs to the system, such as anything in `/etc`, use `sudoedit`:

```bash
sudoedit /etc/hosts
```

<!-- cx -->

## nano shortcuts

The bottom of the screen lists shortcuts. `^` means `Ctrl` and `M-` means `Alt`.

| Keys | Action |
|---|---|
| `Ctrl+O`, then `Enter` | Save |
| `Ctrl+X` | Exit, with a question if there are unsaved changes |
| `Ctrl+W` | Search |
| `Ctrl+\` | Search and replace |
| `Ctrl+K` | Cut the line |
| `Ctrl+U` | Paste |
| `Alt+U` | Undo |
| `Alt+G` | Go to a line number |

Open a file at a given line, for example one from an error message, with `nano +42 app.conf`. Add line numbers with `nano -l app.conf`.

## vim in two minutes

`vim` has modes. It starts in normal mode, where keys are commands. Press `i` to type text, and `Esc` to go back.

| Keys | Action |
|---|---|
| `i` | Start typing |
| `Esc` | Back to normal mode |
| `:w` | Save |
| `:q` | Quit |
| `:wq` | Save and quit |
| `:q!` | Quit and throw away the changes |
| `/word`, then `n` | Search, then the next match |
| `dd` | Cut the line |
| `p` | Paste below |
| `u` | Undo |
| `:42` | Go to line 42 |
| `:%s/old/new/gc` | Replace everywhere, asking each time |

**Stuck in vim?** Press `Esc`, type `:q!` and press `Enter`. You leave without saving.

If `vim` isn't installed, run `sudo apt install vim`. `vimtutor` then gives you a half-hour lesson.

## Edit system files safely

`sudoedit` opens a copy of the file as your own user and puts it back when you save and exit. The editor itself never runs as root.

Before you change an important file, make a copy next to it:

```bash
sudo cp -a /etc/ssh/sshd_config /etc/ssh/sshd_config.bak
sudoedit /etc/ssh/sshd_config
```

Then see exactly what you changed:

```bash
sudo diff /etc/ssh/sshd_config.bak /etc/ssh/sshd_config
```

Test the file before you reload the service. Many programs have a check:

| File | Check |
|---|---|
| SSH server | `sudo sshd -t` |
| Nginx | `sudo nginx -t` |
| Apache | `sudo apache2ctl configtest` |
| `/etc/fstab` | `sudo findmnt --verify` |

Some files have their own editing command. Use `sudo visudo` for sudoers and `crontab -e` for cron jobs, because they check the syntax for you.

When you edit SSH settings on a remote server, keep your session open and test a new login in a second terminal.

## Change text without opening an editor

`sed` replaces text, which is handy in scripts or for many files. Preview the result first. This prints only the lines that would change:

```bash
sed -n 's/8080/9090/gp' app.conf
```

If that's right, change the file and keep the original as `app.conf.bak`:

```bash
sed -i.bak 's/8080/9090/g' app.conf
```

To add a line at the end of a file:

```bash
echo 'LOG_LEVEL=info' >> app.conf
```

Use two arrows. A single `>` replaces the whole file.

## Set your default editor

Commands such as `crontab -e` and `sudoedit` open the default editor. Pick one for the whole system from a menu:

```bash
sudo update-alternatives --config editor
```

For your user only, add `export EDITOR=vim` to `~/.profile`. [How to Set Environment Variables](/how-to/environment-variables-path-linux) explains how that works.

## Common errors

**"File is unwritable" or "Permission denied" when you save.** You opened a protected file without rights. In `nano`, press `Ctrl+O` and save it under `/tmp/myfile`. In `vim`, use `:w /tmp/myfile`. Then open the original with `sudoedit` and copy your changes over.

**"Found a swap file" in vim.** The file is open in another `vim`, or `vim` was cut off earlier. If the message says the process is still running, press `Q` to quit and go back to that session. Only if that session has ended, press `R` to recover the changes, save them, and then delete the `.swp` file that the message names.

**The terminal freezes after `Ctrl+S`.** That key can pause the output. Press `Ctrl+Q` to continue.

**`bash\r: No such file or directory` when you run a script.** It was saved on Windows with different line endings. Fix it with `sed -i 's/\r$//' script.sh`.

## Frequently asked questions

### Which editor should I use, nano or vim?

Start with `nano`. It shows its shortcuts on the screen and works like an ordinary text editor. `vim` is worth learning if you edit files on servers every day.

### How do I save and exit nano?

Press `Ctrl+O`, then `Enter`, to save, and `Ctrl+X` to exit. You can also press `Ctrl+X` first, answer `Y`, and press `Enter`.

### How do I edit a file on a remote server?

Log in [over SSH](/how-to/ssh-into-linux-server) and use `nano` or `vim` there. With VS Code, the Remote - SSH extension lets you edit server files in your usual window.
