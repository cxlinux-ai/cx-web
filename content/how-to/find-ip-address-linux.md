---
title: "How to Find Your IP Address on Linux (ip, hostname)"
description: "Show the IP address on Linux with ip and hostname -I, find the default gateway, public IP, IPv6 address and DNS servers on Ubuntu and Debian servers."
h1: "How to Find Your IP Address on Linux"
primary: "linux show ip address"
cluster: "Networking"
cxPrompt: "what is this server's IP address"
related: "ssh-into-linux-server, check-open-ports-linux, linux-firewall-ufw, ubuntu-server-setup"
updated: 2026-12-23
---

`ip -brief address` prints one line per network interface with its state and addresses. `hostname -I` prints just the addresses, which is handy in scripts.

```bash
ip -brief address
hostname -I
```

<!-- cx -->

## Read the ip output

```text
lo               UNKNOWN        127.0.0.1/8 ::1/128
eth0             UP             203.0.113.10/24 2001:db8::10/64 fe80::1/64
```

Each line shows the interface name, its state and every address with its prefix length (`/24` is the netmask). Ignore `lo`: that is the loopback interface, which every machine has. Interface names vary, such as `eth0`, `ens3` or `enp1s0`.

For full detail, including MAC addresses and which addresses are dynamic, use the long form. Add `-4` or `-6` to show one family:

```bash
ip address
ip -4 address show
ip -6 address show
```

`ip a` is the short spelling of `ip address`. `hostname -I` lists every address except loopback, including Docker bridges such as `172.17.0.1`, and in no guaranteed order, so don't assume the first one is the main address.

## Find the default gateway

The gateway is the router the server sends internet traffic through:

```bash
ip route show default
```

`default via 203.0.113.1 dev eth0` means traffic leaves through `eth0` to `203.0.113.1`. Plain `ip route` shows the whole routing table.

## Private vs public IP

Many servers, and every machine behind a home router, have a **private** address on the interface while the internet sees a different **public** one. These ranges are private or special:

| Range | What it is |
|---|---|
| `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` | Private IPv4 (LAN, cloud VPC) |
| `100.64.0.0/10` | Carrier-grade NAT, shared by your ISP |
| `127.0.0.0/8` | Loopback, this machine only |
| `fe80::/10` | IPv6 link-local, valid only on that network segment |
| `fd00::/8` | IPv6 unique local, the private IPv6 range |

To see the public address, ask an outside service. These are third-party websites, not part of Linux:

```bash
curl -4 ifconfig.me
curl https://api.ipify.org
```

On a cloud VPS the public IPv4 is often not on any interface at all, because the provider translates it to the private address; its control panel shows the mapping.

## IPv6 addresses

In `ip -6 address show`, an address marked `scope global` is not necessarily reachable from the internet: unique-local addresses (`fd00::/8`) also show `scope global`. It is public only if it is a publicly routed address and routing and the firewall allow the traffic. The `fe80::` address marked `scope link` exists on every IPv6 interface and is only used on the local network segment. `curl -6 ifconfig.me` shows the public IPv6 address, if the server has one.

## Which DNS servers am I using?

On Ubuntu, `systemd-resolved` handles DNS, so `/etc/resolv.conf` points to the local stub `127.0.0.53`. Ask `resolvectl` for the real upstream servers:

```bash
resolvectl status
```

On Debian, `systemd-resolved` isn't installed by default, and the servers are listed directly in the file:

```bash
cat /etc/resolv.conf
```

## Setting a static IP

The tool depends on the distribution:

- **Ubuntu** uses netplan. Configuration lives in `/etc/netplan/*.yaml`. Apply changes with `sudo netplan try`, which rolls back automatically unless you confirm, so a mistake doesn't cut off a remote session.
- **Debian** server installs use `/etc/network/interfaces` (ifupdown) by default. Cloud images can use a different tool, so check which files exist before editing.

On a cloud VPS, prefer setting addresses in the provider's panel; the server usually gets them by DHCP.

## Common errors

**"ip: command not found".** Minimal containers can lack the `iproute2` package. Install it with `sudo apt install iproute2`. Older guides use `ifconfig`, which is in the legacy `net-tools` package.

**"curl: command not found".** Install it with `sudo apt install curl`, or use `wget -qO- https://api.ipify.org`.

**`hostname -I` shows an unexpected `172.x` address.** That is usually a Docker or VM bridge, not the address other machines use to reach you. Check `ip -brief address` for the real interface.

## Frequently asked questions

### What's the difference between ip and ifconfig?

`ip` (from `iproute2`) is the current tool and is installed on Ubuntu and Debian. `ifconfig` is from the old `net-tools` package, isn't installed by default and doesn't show everything `ip` does.

### Why is my IP address different from what websites show?

The interface has a private address and your router or provider translates it to a shared public one (NAT). Websites see the public address.

### How do I find another device's IP on my network?

Check your router's list of DHCP clients, or run `ip neigh` to see addresses this machine has recently talked to.
