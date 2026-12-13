const { ApplicationCommand, ApplicationCommandType, ModalBuilder, TextInputBuilder, ActionRowBuilder, ApplicationCommandOptionType } = require("discord.js");
const fs1 = require('fs');
const fetch = require('node-fetch');
const config = require("../../lib/config");
const { JsonDatabase } = require("wio.db");
const db = new JsonDatabase({databasePath:"./database/postagem.json"});

module.exports = {
    name:"delete-key",
    description:"[🤖 Poster] Deletar uma key",
    type: ApplicationCommandType.ChatInput,
    options:[
        {
            name:"key",
            description:"Coloque a key !",
            type: ApplicationCommandOptionType.String,
            required:true,
            autocomplete: true,
        }
    ],
    async autocomplete(interaction) {
      const value = interaction.options.getFocused().toLowerCase();
      let choices = db.all();
  
      const filtered = choices.filter(choice => choice.ID.toLowerCase().includes(value)).slice(0, 25);
  
      if(!interaction) return;
      if(!interaction.member.roles.cache.has(config.roleposter) && interaction.user.id !== config.owner){
        await interaction.respond([
            { name: "Você não tem permissão para usar esse comando!", value: "vcnaotempermlolkkkkk" }
        ]);
      } else if(choices.length === 0){ 
          await interaction.respond([
              { name: "Você não tem nenhuma key criado!", value: "a22139183954312asd92384XASDASDSADASDSADASDASD12398212222" }
          ]);
      } else if(filtered.length === 0) {
          await interaction.respond([
              { name: "Não Encontrei essa key", value: "a29sad183912a213sd92384XASDASDSADASDSADASDASD1239821" }
          ]);
      } else {
          await interaction.respond(
              filtered.map(choice => ({ name: `Key - ${choice.ID} | Descrição - ${choice.data.desc}`, value: choice.ID}))
          );
      }
    },
    run:async(client, interaction) => {
        const key = interaction.options.getString("key");
        if(!interaction.member.roles.cache.get(config.roleposter)) return interaction.reply({content:`❌ | Você não é postador!`, ephemeral: true});
        const prod = await db.get(key);
        if(!prod) return interaction.reply({content:`❌ | Não existe nenhuma key \`${key}\` com este nome.`, ephemeral: true});
        if(interaction.user.id !== prod.postador && interaction.user.id !== config.owner) return interaction.reply({content:`❌ | Apenas o <@${prod.postador}> ou o <@${config.owner}> pode deletar essa key`, ephemeral: true});

        await interaction.reply({content:`🔁 | Aguarde um momento, estou deletando a key....`, ephemeral: true});
        await fs1.unlinkSync(`./sources/${prod.plano}/${prod.nomearquivo}`);
        await db.delete(`${key}`);
        interaction.editReply({content:`✅ | A key \`${key}\` foi deletada com sucesso!`});

    }  
}