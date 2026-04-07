const fs = require('fs');
const https = require('https');

async function download() {
  if (!fs.existsSync('assets')) fs.mkdirSync('assets');
  
  const urls = [
    { url: "https://scontent.fuio10-1.fna.fbcdn.net/v/t39.30808-6/550892357_1310116964112811_7898361273908582840_n.jpg?stp=cp6_dst-jpg_tt6&_nc_cat=104&ccb=1-7&_nc_sid=dd6889&_nc_ohc=yaJPxGqhVowQ7kNvwH6On7k&_nc_oc=AdrzPeI2ZQoqnIXTivSQ-HWzMbZhPNEHa9SkY3dl5OIdixiH9WmM0IUZUP8Cq5dJ_LQ&_nc_zt=23&_nc_ht=scontent.fuio10-1.fna&_nc_gid=0GvJPFbZSlqH8NHxufqI0g&_nc_ss=7a389&oh=00_Af11tYg6XsVwVRqxgK8x98wMPUHlnAE386FgfchtN5IfzA&oe=69DB2C99", name: "assets/fb1.jpg" },
    { url: "https://scontent.fuio10-2.fna.fbcdn.net/v/t39.30808-6/549655298_1310117314112776_2313627255146820352_n.jpg?_nc_cat=102&ccb=1-7&_nc_sid=dd6889&_nc_ohc=Cs50Qqu7fMcQ7kNvwGIUNWh&_nc_oc=AdoPdOvFaUT8h3eajE3sI7Ip3oXcja_vH9v5bypnl_EWninR3kOEYdD8MI6uBj20YRw&_nc_zt=23&_nc_ht=scontent.fuio10-2.fna&_nc_gid=6iERMiLwU1mA1klsvh9Gig&_nc_ss=7a389&oh=00_Af1b96rQcwNwwmXgz4t0YUp2CkRIqf_In5H1zEztwNU0Vw&oe=69DB25CB", name: "assets/fb2.jpg" },
    { url: "https://scontent.fuio10-2.fna.fbcdn.net/v/t39.30808-6/548608205_1310117407446100_7169429532822108151_n.jpg?_nc_cat=100&ccb=1-7&_nc_sid=dd6889&_nc_ohc=Q5iXRFNTix4Q7kNvwEjCGI2&_nc_oc=AdqxUmKR_T-m-2mtLc4YzRdzPMf-D27pWMHXJyR738z-f7tsKG5Xjoews8Mt0_SXb_o&_nc_zt=23&_nc_ht=scontent.fuio10-2.fna&_nc_gid=DADiqFkSWFXAogJ5919oQw&_nc_ss=7a389&oh=00_Af0TkwLIPhO9kWKmCluuo5PxYGGuVC0JDRCN3jDARrkiAQ&oe=69DB3DC0", name: "assets/fb3.jpg" },
    { url: "https://scontent.fuio10-2.fna.fbcdn.net/v/t39.30808-6/549655458_1310117017446139_1241130951310114124_n.jpg?_nc_cat=104&ccb=1-7&_nc_sid=dd6889&_nc_ohc=9Y7S9S9S9S9S9S9S9S9S9S&_nc_oc=AdpZ4zC0h18l98e7N7y06p2N4e8n7r5u8i9o0p1q2r3s4t5u6v7w8x9y0z1a2b3c4&_nc_zt=23&_nc_ht=scontent.fuio10-2.fna&_nc_gid=A6399D9D9D9D9D9D9D9D9D9D9D9D9D9&_nc_ss=7a389&oh=00_Af1A2B3C4D5E6F&oe=69DB25CB", name: "assets/fb4.jpg" },
    { url: "https://scontent.fuio10-1.fna.fbcdn.net/v/t39.30808-6/549478230_1310117200779454_5540952186540056625_n.jpg?_nc_cat=104&ccb=1-7&_nc_sid=dd6889&_nc_ohc=gr3CmAFYVwQQ7kNvwEaQIUX&_nc_oc=AdqxmAGnCpEQR5aQnc7zv-urW3kpzhQpsOgAh7OH-tbBrrmkfVwrW1GJ5ca5sTgmg_M&_nc_zt=23&_nc_ht=scontent.fuio10-1.fna&_nc_gid=ZB2QibIwC_2SboWl6RXiZA&_nc_ss=7a389&oh=00_Af3J8yEOWnVLJtQIEvvcvbHBbp_pyVf9H53zysGI4eGePA&oe=69DB33B8", name: "assets/fb5.jpg" },
    { url: "https://scontent.fuio10-1.fna.fbcdn.net/v/t39.30808-6/549711021_1310117147446126_4713034023055831123_n.jpg?_nc_cat=101&ccb=1-7&_nc_sid=dd6889&_nc_ohc=Ge_uTF_p190Q7kNvwGe_uTF&_nc_oc=Adp969wGhcTTsgRPquu4bfs9EqiUr-T0yCEVpMRXPrfSQ_DGo6vBS8GZNl7kCUNCFNM&_nc_zt=23&_nc_ht=scontent.fuio10-1.fna&_nc_gid=4l_ZfGJgHP1MU2upEZjP7A&_nc_ss=7a389&oh=00_Af2zra9DOghN5JjaGddw2gkGkLW71PueswWyUdhZziGyug&oe=69DB261B", name: "assets/fb6.jpg" },
    { url: "https://scontent.fuio10-2.fna.fbcdn.net/v/t39.30808-6/548608205_1310117440779430_8521328157465253826_n.jpg?_nc_cat=100&ccb=1-7&_nc_sid=dd6889&_nc_ohc=Q5iXRFNTix4Q7kNvwEjCGI2&_nc_oc=AdqxUmKR_T-m-2mtLc4YzRdzPMf-D27pWMHXJyR738z-f7tsKG5Xjoews8Mt0_SXb_o&_nc_zt=23&_nc_ht=scontent.fuio10-2.fna&_nc_gid=DADiqFkSWFXAogJ5919oQw&_nc_ss=7a389&oh=00_Af0TkwLIPhO9kWKmCluuo5PxYGGuVC0JDRCN3jDARrkiAQ&oe=69DB3DC0", name: "assets/fb7.jpg" },
    { url: "https://scontent.fuio10-2.fna.fbcdn.net/v/t39.30808-6/549655354_1310117030779471_488698838093339333933393393_n.jpg?_nc_cat=110&ccb=1-7&_nc_sid=dd6889&_nc_ohc=Cs50Qqu7fMcQ7kNvwGIUNWh&_nc_oc=AdoPdOvFaUT8h3eajE3sI7Ip3oXcja_vH9v5bypnl_EWninR3kOEYdD8MI6uBj20YRw&_nc_zt=23&_nc_ht=scontent.fuio10-2.fna&_nc_gid=6iERMiLwU1mA1klsvh9Gig&_nc_ss=7a389&oh=00_Af1b96rQcwNwwmXgz4t0YUp2CkRIqf_In5H1zEztwNU0Vw&oe=69DB25CB", name: "assets/fb8.jpg" }
  ];

  for (let item of urls) {
    try {
      const resp = await fetch(item.url, {
        headers: {
            "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
        }
      });
      if (resp.ok) {
        const buffer = await resp.arrayBuffer();
        fs.writeFileSync(item.name, Buffer.from(buffer));
        console.log(`Downloaded ${item.name}`);
      } else {
        console.log(`Failed ${item.name}`, resp.status);
      }
    } catch (e) {
      console.log(`Error downloading ${item.name}: ${e.message}`);
    }
  }
}

download();
