const { ApplicationCommand, ApplicationCommandType, ModalBuilder, TextInputBuilder, ActionRowBuilder, ApplicationCommandOptionType, EmbedBuilder } = require("discord.js");
const fs1 = require('fs');
const fetch = require('node-fetch');
const config = require("../../lib/config");
const { JsonDatabase } = require("wio.db");
const db = new JsonDatabase({databasePath:"./database/postagem.json"});

module.exports = {
    name:"keylist",
    description:"[🍃 Geral] Veja todas as key's disponíveis.",
    type: ApplicationCommandType.ChatInput,
    options:[
        {
            name:"postador",
            description:"Deseja ver de algum postador específico?",
            type: ApplicationCommandOptionType.User,
            required:false
        }
    ],
    run:async(client, interaction) => {
        const postador = interaction.options.getUser("postador") || "Não foi escolhido";
        if(postador === "Não foi escolhido") {
            const all = await db.all();
            if(all.length <= 0 ) return interaction.reply({content:`❌ | Não existe nenhuma KEY!`, ephemeral:true});
            
            let msg = "";
            all.map((a, index) => {
                msg += `- ${index + 1}° | Postador: <@${a.data.postador}>\n - 🔑 | Key: \`${a.ID}\`\n - 🔎 | Publico: ${a.data.plano}\n - 📋 | Descrição: \`${a.data.desc}\`\n\n`;
            });

            if (msg.length > 3000) {
                fs1.writeFileSync('msg.txt', msg);
                return interaction.reply({content:`✅ | A lista de chaves foi salva em um arquivo de texto.`, files:["msg.txt"],});
            }

            interaction.reply({
                embeds:[
                    new EmbedBuilder()
                    .setTitle(`${interaction.guild.name} | KeyList's`)
                    .setDescription(`${msg}`)
                    .setColor("Random")
                    .setAuthor({name:`${interaction.user.username}`, iconURL: interaction.member.displayAvatarURL()})
                    .setTimestamp()
                    .setFooter({text:`${interaction.guild.name}`, iconURL: interaction.guild.iconURL()})
                ],
            });
        } else {
            const all = await db.all().filter(a => a.data.postador === postador.id);
            if(all.length <= 0 ) return interaction.reply({content:`❌ | Este usuário não postou nada!`, ephemeral:true});

            let msg = "";
            all.map((a, index) => {
                msg += `- ${index + 1}° - Postador: <@${a.data.postador}>\n - 🔑 | Key: \`${a.ID}\`\n - 🔎 | Publico: ${a.data.plano}\n - 📋 | Descrição: \`${a.data.desc}\`\n\n`;
            });

            if (msg.length > 3000) {
                fs1.writeFileSync('msg.txt', msg);
                return interaction.reply({content:`✅ | A lista de chaves foi salva em um arquivo de texto.`,files:["msg.txt"],});
            }

            interaction.reply({
                embeds:[
                    new EmbedBuilder()
                    .setTitle(`${interaction.guild.name} | KeyList's`)
                    .setDescription(`${msg}`)
                    .setColor("Random")
                    .setAuthor({name:`${interaction.user.username}`, iconURL: interaction.member.displayAvatarURL()})
                    .setTimestamp()
                    .setFooter({text:`${interaction.guild.name}`, iconURL: interaction.guild.iconURL()})
                ],
            });
        }
    }
}
